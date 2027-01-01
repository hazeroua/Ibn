extends Node3D
## node outils/godot.mjs lancer res://foule/outils/essai_details.tscn 120
## Pour mesurer le rendu isolé, lancer aussi en fenêtre à 1600 × 900,
## --disable-vsync --fixed-fps 60. Une avancée de la prière par image.
## Ajouter -- --temoin-fixe pour répéter la prise sur les mêmes maillages
## sans avancer les poses ni recalculer les distances.
const Couture := preload("res://corps/couture/personne.gd")
const N := 90
const IMAGES := 300
const AMORCE := 60
var salle := PriereFoule.new()
var mobiles: Array[PassantFoule] = []
var camera := Camera3D.new()
var erreurs := 0
var seconde := Camera3D.new()
var sources: Dictionary[MeshInstance3D,ArrayMesh] = {}
var habits: Dictionary[MeshInstance3D,MeshInstance3D] = {}

func _ready() -> void:
	_jouer.call_deferred()

func _jouer() -> void:
	seed(1347)
	Heure.set_process(false)
	Reglages.qualite = 2
	get_tree().physics_interpolation = false
	get_window().mode = Window.MODE_WINDOWED
	get_window().size = Vector2i(1600,900)
	var soleil := DirectionalLight3D.new()
	soleil.rotation_degrees = Vector3(-42,155,0)
	soleil.shadow_enabled = true
	add_child(soleil)
	add_child(camera)
	add_child(seconde)
	camera.fov = 84
	camera.make_current()
	camera.look_at_from_position(Vector3(0,4.2,-4.8),Vector3(0,.65,5))
	add_child(salle)
	salle.set_physics_process(false)
	# Même fabrication, mêmes transferts de mailles que dans la salle.
	# Ici les places ne dépendent ni d'un lieu ni de l'arrivée des passants.
	var rangs: Array[Transform3D] = []
	for i in N:
		var place := Vector3((i%10-4.5)*.96,0,floori(i/10.0)*2.1)
		rangs.append(Transform3D(Basis.IDENTITY,place))
	salle.preparer(null,rangs)
	for i in N:
		var place := rangs[i].origin
		if i<PriereFoule.ORANTS:
			salle._fabriquer(i)
			salle.orants[i].position = place
			salle.orants[i].show()
			salle._poses[i] = true
			var orant := salle.orants[i]
			var chair := orant.find_child("Chair",true,false) as MeshInstance3D
			sources[chair] = chair.mesh
			habits[chair] = orant.find_child("Habit",true,false)
		else:
			var p := PassantFoule.new()
			add_child(p)
			p.preparer(i,{"femme":false,"age":40})
			p.paraitre(place,0)
			p.etat = PassantFoule.Etat.RANG
			p.corps.rang = true
			mobiles.append(p)
			salle.gens.append(p)
			_retenir(p.corps)
	salle.temps = PriereFoule.Temps.PRIE
	salle.compter_arrives()
	salle._prier()
	await get_tree().process_frame
	await _mesure()
	if "--temoin-fixe" in OS.get_cmdline_user_args():
		var regie := get_viewport().get_meta(&"couture_foule") as Couture.Regie
		regie.set_process(false)
		await _mesure(true)
		regie.set_process(true)
	if "--mesure-seule" not in OS.get_cmdline_user_args():
		await _verifier()
	print("VERDICT détails ",erreurs," écart(s)")
	get_tree().quit(int(erreurs>0))

func _exiger(ok: bool, texte: String) -> void:
	if not ok:
		erreurs += 1
		push_error(texte)

func _compilations() -> int:
	var total := 0
	for compteur in [Performance.PIPELINE_COMPILATIONS_CANVAS, Performance.PIPELINE_COMPILATIONS_MESH,
			Performance.PIPELINE_COMPILATIONS_SURFACE, Performance.PIPELINE_COMPILATIONS_DRAW,
			Performance.PIPELINE_COMPILATIONS_SPECIALIZATION]:
		total+=int(Performance.get_monitor(compteur))
	return total

func _mesure(fixe := false) -> void:
	var cadres := 0
	for t in salle.places:
		if camera.is_position_in_frustum(t.origin) and camera.is_position_in_frustum(t.origin+Vector3.UP*2):
			cadres += 1
	_exiger(cadres==N and salle.presents()==N,"Nombre de priants cadrés "+str(cadres))
	print("TEST ", "témoin fixe, " if fixe else "prière animée, ",cadres," personnes dans le champ")
	var delais := PackedInt64Array()
	var vue := get_viewport()
	var rid := vue.get_viewport_rid()
	var rendu := DisplayServer.get_name()!="headless"
	var gpu := PackedFloat64Array()
	if rendu:
		RenderingServer.viewport_set_measure_render_time(rid,true)
	var phase := _compilations()
	var amorce := 0
	var noeuds := 0
	var ecart_noeuds := 0
	var compilations := 0
	var ressources := 0
	var animation := 0
	var soumission := 0.0
	var pire := 0
	var image := 0
	var variations := 0
	for i in IMAGES+AMORCE:
		var debut := Time.get_ticks_usec()
		if not fixe:
			for m in salle.meneurs:
				m.animer(Vector3.ZERO,true,1./60)
			for p in mobiles:
				p.corps.animer(Vector3.ZERO,true,1./60)
		var poses := Time.get_ticks_usec()-debut
		await get_tree().process_frame
		var duree := Time.get_ticks_usec()-debut
		var compte := int(Performance.get_monitor(Performance.OBJECT_RESOURCE_COUNT))
		if i<AMORCE:
			amorce=maxi(amorce,duree)
		if i==AMORCE-1:
			noeuds=get_tree().get_node_count()
			compilations=_compilations()
			ressources=compte
		if i>=AMORCE:
			ecart_noeuds=maxi(ecart_noeuds,absi(get_tree().get_node_count()-noeuds))
			variations=maxi(variations,absi(ressources-compte))
			animation=maxi(animation,poses)
			if duree>pire:
				pire=duree
				image=i+1
			delais.append(duree)
			if rendu:
				soumission=maxf(soumission,RenderingServer.viewport_get_measured_render_time_cpu(rid))
				gpu.append(RenderingServer.viewport_get_measured_render_time_gpu(rid))
		if i==AMORCE-1 or (rendu and i in [0,5,30,119,239]):
			print("TEST image ",i+1," à ",Time.get_ticks_msec()," ms, durée µs ",duree)
	print("TEST amorçage max µs ",amorce,", compilations au départ et après amorçage ",phase,"/",compilations,
		", variation des nœuds pendant la mesure ",ecart_noeuds)
	print("TEST pire image ",image,", animation max µs ",animation,", soumission CPU max ms ",soumission,
		", compilations après amorce ",_compilations()-compilations,", variation ressources ",variations,
		", corps actifs ",salle.presents())
	delais.sort()
	if rendu:
		RenderingServer.viewport_set_measure_render_time(rid,false)
		gpu.sort()
		print("TEST GPU médiane/pire ms ",gpu[IMAGES/2],"/",gpu[-1])
		_exiger(vue.get_render_info(Viewport.RENDER_INFO_TYPE_VISIBLE,Viewport.RENDER_INFO_DRAW_CALLS_IN_FRAME)>=N,"Rangs absents du rendu")
	print("TEST ",DisplayServer.get_name()," ",vue.size," ",cadres," priants, échelle ",vue.scaling_3d_scale,", ",IMAGES,
		" images, médiane/p95/pire µs ",delais[IMAGES/2],"/",delais[IMAGES*95/100],"/",delais[-1],
		", primitives ",vue.get_render_info(Viewport.RENDER_INFO_TYPE_VISIBLE,Viewport.RENDER_INFO_PRIMITIVES_IN_FRAME),
		", appels ",vue.get_render_info(Viewport.RENDER_INFO_TYPE_VISIBLE,Viewport.RENDER_INFO_DRAW_CALLS_IN_FRAME))

func _retenir(c: CorpsAnime) -> void:
	var chair := c.squelette.get_node(^"Chair") as MeshInstance3D
	sources[chair] = c._source_proche
	habits[chair] = c.squelette.get_node(^"Habit")

func _verifier() -> void:
	var regie := get_viewport().get_meta(&"couture_foule") as Couture.Regie
	_exiger(regie.tenues.size()==N and sources.size()==N,"Inscription des 90 tenues")
	_verifier_budget(regie)
	# Quand on se retourne, les orants entièrement sortis du cadre
	# n'absorbent plus le budget. La réserve reste toujours comptée.
	var cadre := camera.transform
	var cout := regie.dernier_total
	camera.rotate_y(PI)
	await get_tree().process_frame
	var rejetes := 0
	for t in regie.tenues:
		rejetes += int(t.hors_champ)
	_exiger(rejetes==salle.orants.size(),"Rejet du fond de la salle")
	camera.transform = cadre
	await get_tree().process_frame
	_exiger(regie.dernier_total==cout,"Retour au plan large")
	await _talons()
	# Changer de plan pendant la prière sans redonner de pose au squelette.
	salle.process_mode = Node.PROCESS_MODE_DISABLED
	var invite := salle.orants.filter(func(o: Node) -> bool: return o.has_node(^"Chair"))[0] as StaticBody3D
	for qualite in [2,0]:
		Reglages.qualite = qualite
		await _plan(camera,Vector3(0,1.5,-50),"cour")
		await _plan(camera,invite.position+Vector3(0,1.48,2.5),"invité")
		await _plan(seconde,salle.meneurs[0].global_position+Vector3(0,1,1),"meneur")
		await _plan(camera,mobiles[-1].position+Vector3(0,1,2.5),"arrivant")
		await _plan(seconde,salle.orants[24].position+Vector3.UP,"rangs serrés")
		_verifier_budget(regie)
	Reglages.qualite = 2
	salle.hide()
	for p in mobiles:
		p.hide()
	var temoin := mobiles[0]
	temoin.show()
	temoin.corps.rang = false
	await _plan(camera,temoin.position+Vector3.BACK*2,"rue")
	temoin.corps.poser(&"assis")
	for i in 50:
		temoin.corps.animer(Vector3.ZERO,true,1./60)
	await get_tree().process_frame
	await get_tree().process_frame
	var tissu := temoin.corps.squelette.get_node(^"Habit") as MeshInstance3D
	var poids := tissu.get_blend_shape_value(1)
	_exiger(poids>.95,"Pose en tailleur "+str(poids))
	await _plan(seconde,temoin.position+Vector3.BACK*37,"assis loin")
	await _plan(camera,temoin.position+Vector3.BACK*2,"assis près")
	_exiger(is_equal_approx(tissu.get_blend_shape_value(1),poids),"Pose assise perdue à la coupe")
	var berger := Couture.passant(674,{"metier":&"berger"})
	var acteur := Couture.passant(124,{"profil":"marchand"})
	for c: CorpsAnime in [berger,acteur]:
		add_child(c)
		_retenir(c)
	acteur.sobre = false
	acteur.position.x = 2
	get_tree().physics_interpolation = true
	await get_tree().physics_frame
	camera.position = Vector3(0,1,42)
	camera.make_current()
	await get_tree().physics_frame
	get_tree().paused = true
	# Les déplacements suivants s’effectuent au début de la boucle de dessin.
	await get_tree().process_frame
	await _plan(camera,Vector3(0,1,42),"récit et berger loin")
	await _plan(camera,Vector3(1,1,2),"récit et berger approche")
	await _plan(seconde,Vector3(1,1,2),"récit et berger près")
	get_tree().paused = false
	get_tree().physics_interpolation = false
	# Un même invité parcourt les quatre niveaux sans changer de chef.
	temoin.hide()
	berger.hide()
	acteur.hide()
	for o in salle.orants:
		o.visible = o==invite
	salle.show()
	var visage := invite.get_node(^"Chair") as MeshInstance3D
	var robe := habits[visage]
	var base := sources[visage]
	_exiger(base.has_meta(&"niveaux"),"Portrait racine absent")
	if base.has_meta(&"niveaux"):
		var choix: Array = base.get_meta(&"niveaux")
		for i in 4:
			await _plan(camera,invite.position+Vector3.BACK*[2.,8.,16.,32.][i],"palier "+str(i))
			_exiger(visage.mesh==(base if i==0 else choix[2*i-1]) and robe.mesh==choix[2*i],"Paire incorrecte "+str(i))

func _talons() -> void:
	# La pose des bras est partagée. Les valeurs de mélange, elles,
	# appartiennent à chaque instance du vêtement.
	var comptes := 0
	# L'animation tourne déjà. Avancer de la durée restante au lieu
	# de remettre en route la même boucle depuis sa position courante.
	var ecoule := (IMAGES+AMORCE)/60.
	for temps: float in [29.,33.]:
		for m in salle.meneurs:
			m.animer(Vector3.ZERO,true,temps-ecoule)
		ecoule=temps
		await get_tree().process_frame
		await get_tree().process_frame
		for m in salle.meneurs:
			var p := m.squelette.get_node(^"Pans") as Couture.Plis
			if not p.tunique:
				continue
			var assis := temps<30.
			_exiger(absf(p.habit.get_blend_shape_value(0)-float(assis))<.01,"Tunique du meneur à "+str(temps))
			for j in range(1,p.rang.size(),2):
				comptes+=1
				_exiger(absf(p.rang[j].get_blend_shape_value(0)-float(assis))<.01,"Tunique partagée à "+str(temps))
	_exiger(comptes>0,"Aucun invité en tunique")
	print("TEST partage des appuis sur les talons et au sol ",comptes)

func _plan(cam: Camera3D,oeil: Vector3,nom: String) -> void:
	cam.position = oeil
	cam.make_current()
	await get_tree().process_frame
	var proches := 0
	var vus := 0
	for portrait in sources:
		var habit := habits[portrait]
		if not habit.is_visible_in_tree():
			continue
		vus += 1
		var distance := oeil.distance_to(habit.global_position)
		var base := sources[portrait]
		_exiger(portrait.skeleton==habit.skeleton and portrait.visible!=habit.mesh.has_meta(&"fusion"),nom+" visage et habit dissociés")
		if distance<5.:
			proches += 1
			_exiger(portrait.visible and portrait.mesh==base and base.has_meta(&"niveaux") and habit.mesh==base.get_meta(&"niveaux")[0],nom+" voisin dégradé à "+str(distance))
		elif distance>30.:
			_exiger(base.has_meta(&"niveaux") and habit.mesh==base.get_meta(&"niveaux")[6],nom+" tenu au premier plan")
	_exiger(vus>0,nom+" cadre vide")
	print("TEST ",nom," ",proches," proches sur ",vus)

func _verifier_budget(regie: Couture.Regie) -> void:
	var dernier := 0.
	var premier := INF
	for t in regie.tenues:
		if t.niveau<3:
			dernier = maxf(dernier,t.distance)
		if t.niveau>t.voulu:
			premier = minf(premier,t.distance)
	_exiger(premier<INF and dernier<=premier,"Le fond doit céder entièrement avant les premiers rangs")
