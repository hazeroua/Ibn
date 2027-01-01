extends "res://recit/outils/essai_matin.gd"
var fin: Recit.Enquete
var fait := false
var etrier := 0.
var pieds := 0
var degagement := INF

func lot(parent: Node, mode: String, n: int) -> void:
	essai = parent
	essai.get_tree().physics_interpolation = false
	if DisplayServer.get_name()=="headless":
		essai.get_window().content_scale_aspect = Window.CONTENT_SCALE_ASPECT_KEEP
		essai.get_window().size = Vector2i(1920,1080)
	if mode=="--cout4": await _monde()
	else: await _seul("m1_prologue" if mode=="--chapitre4" else "m2_tambours")
	h = Monde.heros as Heros
	b = Monde.barq as Barq
	essai.h = h
	essai.r = r
	fin = r.enquete
	t = r.lieux.ville.denouement
	if mode.begins_with("--mur="):
		for i in range(int(mode.get_slice("=",1)),int(mode.get_slice("=",1))+n):
			await _grimper(i)
			if essai.erreurs: break
	elif mode=="--armee": await _armee()
	elif mode=="--fin": await _epilogue()
	elif mode=="--chapitre4": await _chapitre_complet()
	elif mode=="--cout4": await _cout_final()
	fait = true

func _grimper(i: int) -> void:
	var suite := r.lire("m2_tambours")
	if i!=0: r.traces.appel_vu = 1
	r.ouvrir(suite)
	await essai.pas(10)
	var route: Array = t.montee
	if i==0:
		await essai.pas(480)
		route = t.vers_mur+t.montee
	else:
		var v := Vector3((i-5.5)*.064,0,sin(i*1.3)*.26)
		h.placer(h.global_position+v,PI+v.x)
		await essai.pas(6)
	await _ascension(route,i)

func _ascension(route: Array,i: int) -> void:
	var g := Marche.new()
	g.commencer(h,route,true)
	var dernier := h.global_position
	var continu := true
	while r.id=="m2_tambours" and not g.conduire(1./60):
		if h.global_position.distance_to(dernier)>.48: continu = false
		dernier = h.global_position
		await essai.pas(1)
	g.relacher()
	print("Départ ",i," ",g.erreur," à ",dernier," Rachid ",fin.fin.dernier_appui," vers ",r.rachid.indice)
	essai.voir(g.erreur.is_empty() and continu and dernier.y>r.lieux.points.rempart_ouest.y-.65 and r.id=="m2_armee","montée continue")
	essai.voir(fin.fin.dernier_appui.distance_to(r.lieux.points.rempart_rachid)<3,"arrivée de Rachid")

const Cadre := preload("res://recit/outils/cadre.gd")

func _armee() -> void:
	await _ouvrir("m2_armee")
	var film := fin.fin.armee
	var troupe := film.troupe as Node
	print("Colonne ",troupe.nombre," dont ",troupe.chameaux," chameaux, ",troupe.drapeaux," étendards, ",troupe.triangles," triangles, ",troupe.appels," surfaces, ",troupe.octets," octets")
	essai.voir(troupe.nombre>1500 and troupe.chameaux>30 and troupe.drapeaux>25,"ampleur")
	var avant := PackedFloat64Array()
	var pendant := PackedFloat64Array()
	var prise := 0.
	var maximum := 0.
	var ecart := 0.
	var vu := -1
	var phrases := 0
	var derniere := -1
	var attente := 0
	for j in 6100:
		if r.id!="m2_armee": break
		if r.ligne!=derniere:
			derniere = r.ligne
			attente = 0
		attente += 1
		if derniere>=0 and attente in [15,78]:
			if attente==15:
				phrases += 1
				essai.voir(r.ecran.encre.lignes.size() in [1,2],"deux lignes au plus")
			essai.voir(Cadre.visible(r),"cadre "+str(phrases))
		if film.plan!=vu or (film.escorte and j%4==0) or (film.plan<=5 and j%30==0):
			var part := preload("res://recit/outils/cadre_fin.gd").maximum(film)
			if film.plan!=vu: print("Seuil plan ",film.plan," · ",part)
			if film.plan==1 and vu!=film.plan:
				for i in film.escorte.hommes.size():
					var os: Skeleton3D = film.escorte.hommes[i].squelette
					os.skeleton_updated.connect(_appuis.bind(os,film.escorte.montures[i],film.escorte.signes[i],film.camera))
			vu = film.plan
			maximum = maxf(maximum,part)
		if film.escorte and film.temps>7.5:
			for m in film.escorte.signes: ecart = maxf(ecart,m.ecart)
		if j==605:
			var total := _cout_plan(film)
			var exposes := 0
			for p in film.escorte.appuis:
				if preload("res://recit/outils/cadre_fin.gd")._degager(film.camera,film.escorte.lignes[0].global_position+p+Vector3.UP*2.,false):
					exposes += 1
			print("Second rang visible ",exposes," sur ",film.escorte.appuis.size())
			essai.voir(exposes>20,"files dans la poussière")
			essai.voir(total.x<=51000 and total.y<=troupe.appels,"coût du relief rapproché")
			print("Relief rapproché ",total," octets ",troupe.octets+film.escorte.octets)
		if j in [40,605,1040,1376,3742]:
			essai.voir(preload("res://recit/outils/cadre_fin.gd").tester(film),"champ "+str(film.plan))
		if film.voyageur and film.temps>film.COUPE+.6:
			prise = maxf(prise,film.voyageur.lecture.ecart)
		if j==3750:
			var mule: Node3D = film.voyageur
			essai.voir(mule and film.camera.is_position_in_frustum(mule.global_position+Vector3.UP),"mule")
			print("Mule ",mule.global_position," ; assise ",mule.vieux.position," livre ",mule.lecture.volume.global_position.y-mule.global_position.y)
		var debut := Time.get_ticks_usec()
		await essai.pas(1)
		var duree := (Time.get_ticks_usec()-debut)*.001
		if j>60 and j<=360: avant.append(duree)
		if j>500 and j<=800: pendant.append(duree)
	print("Temps moyen par pas sans rendu, panorama ",_moyenne(avant)," ms, rapproché ",_moyenne(pendant)," ms")
	print(phrases," répliques, étape ",r.id," livre ",prise)
	print("Silhouette maximale ",maximum," prise des hampes ",ecart)
	essai.voir(maximum>0 and maximum<=preload("res://recit/escorte.gd").SEUIL and ecart<.01,"échelle des files et hampes en main")
	print("Pieds ",pieds," écart au fer ",etrier," yeux à distance de la hampe ",degagement)
	essai.voir(pieds>200 and etrier<.036,"les quatre pieds dans les étriers")
	essai.voir(degagement>.095,"hampes à l'écart des visages")
	essai.voir(prise<.01,"appui des deux mains sur la reliure")
	essai.voir(phrases==18 and r.id=="m2_tente" and r.traces.has("mule"),"arrivée complète")

# Lire les os après la monte et le drapé, avant que le moteur rétablisse
# les poses des clips. La semelle et le fer sont mesurés dans le même repère.
func _appuis(s: Skeleton3D,b: CorpsCheval,signe: Node,vue: Camera3D) -> void:
	var local := (b.get_global_transform_interpolated()*b.dos()).affine_inverse()*s.get_global_transform_interpolated()
	for cote in 2:
		var pied := s.get_bone_global_pose(s.find_bone("piedG" if cote==0 else "piedD"))
		var semelle := local*(pied*Barq.Cavalier.SEMELLE)
		var fer := Vector3(-.32 if cote==0 else .32,.815,-.09)
		etrier = maxf(etrier,semelle.distance_to(fer))
		pieds += 1
	var pivot: Node3D = signe.pivot
	var oeil := s.to_global(s.get_bone_global_pose(s.find_bone("oeilD")).origin)
	var point := vue.unproject_position(oeil)
	var haut := vue.unproject_position(pivot.to_global(Vector3.UP*2.))
	var bas := vue.unproject_position(pivot.global_position)
	var distance := point.distance_to(Geometry2D.get_closest_point_to_segment(point,bas,haut))
	var metre := point.distance_to(vue.unproject_position(oeil+Vector3.UP))
	degagement = minf(degagement,distance/metre)

func _moyenne(temps: PackedFloat64Array) -> float:
	var somme := 0.
	for mesure in temps: somme += mesure
	return snappedf(somme/maxi(1,temps.size()),.001)

func _sauter() -> void:
	for i in 36:
		if r.id!="m2_armee": break
		r.avancer()
		await essai.pas(2)
	essai.voir(r.id=="m2_tente" and r.traces.has("mule"),"passer la colonne")

func _epilogue() -> void:
	await _ouvrir("m2_convaincre")
	r.traces.jour_lecon = Heure.jour+int(r.donnees.mission2.etapes[0].jours)
	r.traces.duel_rire = 1
	r.traces.joute_finie = 1
	r.sauver()
	controle = Contacts.new()
	controle.installer(r)
	controle.cercle["passant"] = controle.cercle.auditeur1
	r.ouvrir(r.lire())
	for i in 90:
		await essai.pas(1)
		controle.mesurer(r)
	essai.voir(r.id=="m2_tambours" and r.ligne==0 and Cadre.visible(r,true),"ancien signet, le passant")
	r.avancer()
	for i in 78:
		await essai.pas(1)
		controle.mesurer(r)
	print("Bras de la place ",controle.bras," mains ",controle.mains," ",controle.pertes)
	essai.voir(controle.bras>=0 and controle.mains>=0,"bras pendant la rumeur")
	essai.voir(r.ligne==1 and Cadre.visible(r,true),"le maître")
	r.avancer()
	await essai.pas(9)
	r.ouvrir(r.lire())
	await essai.pas(8)
	essai.voir(r.id=="m2_tambours" and r.ligne<0 and h.is_physics_processing(),"reprendre la montée")
	r.ouvrir(r._rang("m2_armee"))
	await essai.pas(74)
	r.ouvrir(r.lire())
	await essai.pas(12)
	essai.voir(r.id=="m2_armee" and fin.fin.armee.temps<1,"reprendre le rempart")
	await _sauter()
	Heure.jour = 1
	r.ouvrir(r.lire())
	await essai.pas(3)
	essai.voir(r.id=="m2_tente" and fin.fin.texte.size()==4 and not r.matin.carton,"Damas")
	var page := r.ecran.encre
	essai.voir(r.damas.film!=null,"retour animé sous la tente")
	page.facteur = 1.26
	page.page = fin.fin.texte
	page._manuscrit(false)
	page.page = []
	essai.voir(page.bas_page>0 and page.bas_page<903,"Damas à 125 %")
	r.avancer()
	essai.voir(r.matin.carton,"carton final")
	await essai.pas(380)
	essai.voir(r.libre and r.id=="libre" and h.is_physics_processing(),"matin libre")
	var jour := Heure.jour
	essai.voir(jour==int(r.traces.jour_lecon)+1,"le lendemain de la leçon")
	essai.voir(r.menu._titre()==r.donnees.mission2.titre and r.menu._deuxieme,"Reprendre au menu")
	var mots: Dictionary = fin.fin.legende
	print("Souvenirs ",mots.keys())
	var moquerie: String = mots.get("bousaid","")
	r.ouvrir(r.lire())
	await essai.pas(9)
	essai.voir(r.libre and Heure.jour==jour and r.traces.has("duel_rire") and not moquerie.is_empty(),"reprendre au même matin")
	for id: String in ["bousaid","abd_salam","rachid","hamdan"]:
		var a: Node3D = r.acteurs[id] if r.acteurs.has(id) else r.matin.cercle.gens[id]
		essai.voir(a.visible and mots.has(id),"présence "+id)
		h.placer(a.global_position+Vector3.BACK*1.25,0)
		await essai.pas(300)
		essai.voir(fin.fin.deja.has(id),"souvenir "+id)
	r.traces.erase("duel_rire")
	r.traces.duel_net = 1
	r.ouvrir(r.index)
	await essai.pas(8)
	essai.voir(fin.fin.legende.get("bousaid","")!=moquerie,"Bou Saïd se souvient du résultat")

func _chapitre_complet() -> void:
	await essai._chapitre()
	if essai.erreurs: return
	t = r.lieux.ville.matin
	await _matin()
	if essai.erreurs: return
	fin = r.enquete
	await essai.pas(120)
	await _bouton()
	essai.voir(not h.monture,"descendre pour les visites")
	if essai.erreurs: return
	var preuves := preload("res://recit/outils/essai_preuves.gd").new()
	preuves.essai = essai
	preuves.r = r
	preuves.b = b
	preuves.h = h
	preuves.e = fin
	preuves.t = r.lieux.ville.campagne
	await preuves._preuves(0,false)
	if essai.erreurs: return
	await preuves._estrade()
	var duel := fin.joute
	for i in 28:
		if r.demande>=0: break
		if duel.etat=="defi":
			for j in r.ecran.encre.options.size():
				if r.ecran.encre.options[j].preuve==duel.duel.manches[duel.manche].juste:
					r.ecran.encre.selection = j
		r.avancer()
	await essai.pas(8)
	essai.voir(r.id=="m2_tambours" and r.ligne==0,"joute puis rumeur")
	if essai.erreurs: return
	r.avancer()
	r.avancer()
	t = r.lieux.ville.denouement
	await _ascension(t.vers_mur+t.montee,0)
	if essai.erreurs: return
	await _sauter()
	r.avancer()
	r.avancer()
	await essai.pas(10)
	print("Dernière étape ",r.id," traces ",r.traces.keys())
	essai.voir(r.libre and r.id=="libre" and r.traces.has_all(["figues","bab_jedid","eau","hommes","feux","duel_net","mule"]),"enchaînement depuis le prologue")

func _cout_final() -> void:
	var gestion: Node = r.get_viewport().get_meta(&"details_corps")
	await _ouvrir("m2_tambours")
	r.avancer()
	r.avancer()
	r._poser("souk_centre",0)
	await essai.pas(210)
	var souk := await essai._temps() as float
	var compte := Vector2i(gestion.dernier_total,gestion.appels)
	print("Souk ",compte," triangles et appels des corps, ",souk," ms par pas")
	await _ouvrir("m2_armee")
	await essai.pas(433)
	var film: Node = r.enquete.fin.armee
	var foule: Node = film.troupe
	var estimation := _cout_plan(film)
	var armee := await essai._temps() as float
	print("Colonne ",estimation," + corps ",Vector2i(gestion.dernier_total,gestion.appels)," ; ",foule.octets+film.escorte.octets," octets de textures, ",armee," ms par pas")
	essai.voir(estimation.x<compte.x and estimation.y<compte.y,"colonne moins lourde que les gens du souk")

func _cout_plan(film: Node) -> Vector2i:
	var groupe: Node3D = film.escorte
	var total := Vector2i.ZERO
	for f in film.troupe.lots:
		if f.brouillard: total += Vector2i(2*f.gens.size(),1)
	for m: MeshInstance3D in groupe.find_children("*","MeshInstance3D",true,false):
		if m.mesh and m.is_visible_in_tree() and m.cast_shadow!=GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY:
			total += Vector2i(m.mesh.get_faces().size()/3,1)
	for lot: MultiMeshInstance3D in groupe.find_children("*","MultiMeshInstance3D",true,false):
		total += Vector2i(lot.multimesh.instance_count*2,1)
	return total
