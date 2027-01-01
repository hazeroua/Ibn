extends "res://recit/outils/essai_matin.gd"
## Les visites isolées chargent le lieu à tester. Le galop, lui, ne replace
## jamais les deux corps après le départ.
const ORDRES := ["012","021","102","120","201","210"]
const Enquete := preload("res://recit/enquete.gd")
var e: Enquete
var termine := false

func jouer(parent: Node, premier: int, _nombre: int) -> void:
	essai = parent
	essai.get_tree().physics_interpolation = false
	var mode := arguments[premier]
	if mode=="--reprises3": await _monde()
	else: await _seul("m2_conteur" if mode=="--budget3" else "m2_preuves")
	h = Monde.heros as Heros
	b = Monde.barq as Barq
	essai.h = h
	essai.r = r
	t = r.lieux.ville.campagne
	if mode=="--budget3":
		await _cout()
		return
	await _ouvrir("m2_retour" if mode=="--retour3" else "m2_preuves")
	e = r.enquete
	if mode.begins_with("--preuves="):
		await _preuves(int(mode.get_slice("=",1))-1)
	elif mode=="--joute":
		controle = Contacts.new()
		controle.installer(r)
		await _joute(true)
		await _joute(false)
		print("Contacts du cercle ",controle.passages," bras ",controle.bras," mains ",controle.mains," ",controle.pertes)
		essai.voir(controle.bras>=0 and controle.mains>=0 and controle.lignes<=2,"bras, mains et sous-titres")
	elif mode=="--reprises3":
		await _reprises_suite()
	else:
		await _voyage(mode)
	termine = true

func _preuves(n: int, reprendre := true) -> void:
	if n<0 or n>=ORDRES.size():
		essai.voir(false,"ordre de 1 à 6")
		return
	var ordre: String = ORDRES[n]
	print("Ordre ",ordre," · ",e.camp.points.size()," foyers, ",e.camp.lots.back().multimesh.instance_count," fumées")
	essai.voir(e.camp.points.size()==60 and e.camp.lots.size()==5 and e.camp.lots.back().multimesh.instance_count==t.fumants.size(),"camp")
	for chiffre: String in ordre:
		var i := int(chiffre)
		var touche := InputEventKey.new()
		touche.keycode = KEY_TAB
		touche.pressed = true
		r._input(touche)
		essai.voir(e.carnet and not h.is_physics_processing(),"ouvrir le carnet")
		r.ecran.encre.selection = i
		r.avancer()
		await essai.pas(3)
		essai.voir(e.vise==i and h.is_physics_processing(),"changer de destination")
		var site := e.sites[i]+(Vector3.RIGHT*31 if i==1 else Vector3(2,.0,1.7))
		site.y = Monde.hauteur(site.x,site.z)+.09
		h.placer(site,.91)
		await essai.pas(15)
		if not await _visite(i,n,reprendre): return
		if reprendre and r.id=="m2_preuves":
			var place := h.global_position
			r.ouvrir(r.lire())
			await essai.pas(8)
			essai.voir(r.traces.has(e.CLES[i]) and place.distance_to(h.global_position)<1,"reprise de la visite")
	essai.voir(r.id=="m2_retour" and r.traces.has_all(["eau","feux","hommes","licol","piece_cavalier","dirham"]),"preuves et objets")
	h.placer(_pos(r.lieux.ville.matin.vers_maitre.back()),0)
	await essai.pas(15)
	await _parler()
	essai.voir(r.id=="m2_convaincre","retour au maître")

func _visite(i: int, n: int, reprendre := true) -> bool:
	essai.voir(e.lieu==i,"zone "+e.CLES[i]+" à "+str(e.sites[i]))
	if e.lieu!=i: return false
	if i==1:
		var debut := Engine.get_physics_frames()
		Input.action_press(&"regarder")
		await essai.pas(37)
		Input.action_release(&"regarder")
		await essai.pas(4)
		var deja := e.camp.nombre
		essai.voir(deja>0 and deja<60 and not e.observer,"interruption du comptage")
		if reprendre and not h.monture:
			r.ouvrir(r.lire())
			await essai.pas(10)
			essai.voir(e.lieu==1 and e.camp.nombre==deja,"foyers retenus")
		Input.action_press(&"regarder")
		for j in 690:
			if r.ligne>=0: break
			await essai.pas(1)
		Input.action_release(&"regarder")
		var total := (Engine.get_physics_frames()-debut)/float(Engine.physics_ticks_per_second)
		print("Balayage avec interruption et reprise ",total," s")
		essai.voir(e.camp.nombre==60 and total<30,"comptage "+str(e.camp.nombre))
	else: r.avancer()
	var choix := false
	var attendu := ""
	for j in 24:
		if r.ligne<0: break
		await essai.pas(16)
		essai.voir(preload("res://recit/outils/cadre.gd").visible(r),"plan de preuve")
		if not attendu.is_empty():
			essai.voir(attendu==r.dialogue[r.ligne].texte,"suite exacte du choix")
			attendu = ""
		var taille: int = r.ecran.encre.options.size()
		if taille:
			r.ecran.encre.selection = n%taille
			attendu = r.ecran.encre.options[n%taille].suite[0].texte
			choix = true
		r.avancer()
	essai.voir(choix and e.carnet and r.traces.has(e.CLES[i]),"inscription "+e.CLES[i])
	if not e.carnet: return false
	r.avancer()
	await essai.pas(6)
	return true

func _estrade() -> void:
	h.placer(_pos(r.lieux.ville.matin.vers_conteur.back()),-PI*.5)
	await essai.pas(12)
	r.avancer()
	essai.voir(r.ligne>=0,"interrompre le conteur")

func _joute(erreurs: bool) -> void:
	await _ouvrir("m2_convaincre")
	await _estrade()
	var duel := e.joute
	var reponses := 0
	var places := 0
	for k in 60:
		if r.ligne<0: break
		for pose in 23:
			await essai.pas(1)
			controle.mesurer(r)
		essai.voir(preload("res://recit/outils/cadre.gd").visible(r),"plan de joute")
		if duel.etat=="defi":
			if not erreurs and reponses==0:
				await essai.pas(296)
				essai.voir(duel.aide and preload("res://recit/outils/cadre.gd").visible(r),"indice de Rachid")
				await essai.pas(170)
				essai.voir(not duel.aide and r.ecran.encre.texte==duel.question,"revenir au défi")
			var choix: Array = r.ecran.encre.options
			var bonne: String = duel.duel.manches[duel.manche].juste
			var autres := 0
			var viser_juste := not erreurs or duel.essais==2
			for i in choix.size():
				var juste: bool = choix[i].preuve==bonne
				if juste!=viser_juste: continue
				if juste or autres==duel.essais:
					r.ecran.encre.selection = i
					if juste: places |= 1<<i
					break
				autres += 1
			reponses += 1
		r.avancer()
	if not erreurs: essai.voir(places==7,"les trois bonnes réponses changent de place")
	essai.voir(reponses==(9 if erreurs else 3) and duel.convaincus==9,"chaque réponse et tout le cercle")
	essai.voir(r.demande>=0 and r.traces.has("duel_rire" if erreurs else "duel_net"),"sortie de la joute")
	r.avancer()
	await essai.pas(8)
	essai.voir(r.id=="m2_tambours","après la joute")
	r.ouvrir(r.lire())
	await essai.pas(8)
	essai.voir(r.id=="m2_tambours" and r.traces.has("joute_finie"),"signet du débat terminé")
	print(reponses," réponses, ",duel.ratees," moqueries, ",duel.convaincus," convaincus")

func _reprises_suite() -> void:
	await _ouvrir("m2_porte")
	r.traces.bab_jedid = 1
	r.sauver()
	r.ouvrir(r.lire())
	essai.voir(e.revelation and r.id=="m2_revelation","ancien signet de la porte")
	await essai.pas(747)
	essai.voir(r.id=="m2_preuves" and h.is_physics_processing(),"révélation entière")
	for nom: String in r.Matin.ETAPES.slice(6,10):
		await _ouvrir(nom)
		var rang := r.lire()
		essai.voir(rang==r.index,"signet "+nom)
		r.ouvrir(rang)
		await essai.pas(15)
		essai.voir(r.id==nom,"reprise "+nom)
		if e.revelation:
			r.avancer()
			await essai.pas(8)
			essai.voir(r.id=="m2_preuves","révélation passée")
	h.placer(_pos(r.lieux.ville.matin.vers_conteur.back()),-PI*.5)
	await essai.pas(12)
	essai.voir(e.lieu==4,"à portée du tapis")
	h.placer(r.lieux.points.zitouna_place,0)
	await essai.pas(12)
	r.avancer()
	essai.voir(e.lieu<0 and r.ligne<0 and r.ecran.repere.visible,"quitter le cercle")
	await _estrade()
	for k in 8:
		if e.joute.etat=="defi": break
		r.avancer()
	for i in r.ecran.encre.options.size():
		if r.ecran.encre.options[i].preuve=="eau": r.ecran.encre.selection = i
	r.avancer()
	r.avancer()
	r.avancer()
	await essai.pas(5)
	essai.voir(e.joute.manche==1,"première manche")
	var menu := r.menu
	menu.ouvrir()
	menu._action(3)
	menu._action(2)
	var arbre: SceneTree = essai.get_tree()
	await arbre.scene_changed
	var jeu := arbre.current_scene
	menu = jeu.get_node("Menu")
	menu.sauvegarde = essai.TEMPORAIRE
	while menu._charge: await arbre.process_frame
	essai.voir(arbre.paused and not jeu.has_node("Recit"),"abandon de la joute")
	menu._action(0)
	while arbre.paused: await arbre.process_frame
	await essai.pas(8)
	r = jeu.get_node_or_null("Recit")
	h = Monde.heros as Heros
	essai.h = h
	essai.r = r
	essai.voir(r!=null and r.id=="m2_convaincre","retour au cercle")
	await _estrade()
	essai.voir(r.enquete.joute.manche==1 and r.enquete.joute.etat=="defi","manche conservée")

func _cout() -> void:
	await _ouvrir("m2_conteur")
	await _estrade()
	await essai.pas(110)
	var anciens: Vector2i = essai._geometrie(h.corps)
	var enfants := Vector2i.ZERO
	for id: String in r.matin.cercle.PLACE:
		var cout: Vector2i = essai._geometrie(r.matin.cercle.gens[id])
		if id=="petit" or id=="petite": enfants += cout
		else: anciens += cout
	print("Place avant et avec les deux enfants ",anciens," ",anciens+enfants)
	r.matin.cercle.gens.petit.hide()
	r.matin.cercle.gens.petite.hide()
	r.duree = INF
	avant = await essai._temps()
	await _ouvrir("m2_convaincre")
	await _estrade()
	await essai.pas(110)
	r.duree = INF
	print("Joute avec Rachid ",anciens+enfants+essai._geometrie(r.rachid)," ; pas médian conte puis joute ",avant," ",await essai._temps())
	await _ouvrir("m2_preuves")
	var camp := r.enquete.camp
	for d in [65,120,380,630]:
		var total := Vector2i.ZERO
		for lot in camp.lots:
			if d<lot.visibility_range_begin or d>=lot.visibility_range_end: continue
			var m := lot.multimesh.mesh
			var instances := lot.multimesh.visible_instance_count
			if instances<0: instances = lot.multimesh.instance_count
			for i in m.get_surface_count():
				var a := m.surface_get_arrays(i)
				var indices: int = a[Mesh.ARRAY_INDEX].size() if a[Mesh.ARRAY_INDEX]!=null else a[Mesh.ARRAY_VERTEX].size()
				total.x += indices*instances/3
				total.y += 1
		print("Camp à ",d," m, triangles et surfaces ",total)
	termine = true

func _voyage(mode: String) -> void:
	var liste: Array = t.retour.duplicate() if mode=="--retour3" else t.aller.duplicate()
	var approche := 0
	if mode=="--route3":
		await _ouvrir("m2_porte")
		var porte: Array = r.lieux.ville.matin.vers_porte.slice(-3)
		approche = porte.size()
		liste = porte+liste
		liste.append_array(t.traversee)
		liste.append_array(t.retour)
	var q: Array = liste.pop_front()
	# Dans le rempart, les pavés sont au-dessus du terrain.
	var depart := _pos(q) if approche else Vector3(q[0],Monde.hauteur(q[0],q[1])+.15,q[1])
	b.global_position = depart
	b.rotation.y = PI*.5 if approche else (0 if mode=="--retour3" else PI)
	b.reset_physics_interpolation()
	if approche: h.placer(depart+Vector3.BACK*1.25,0)
	else: h.placer(depart+Vector3.RIGHT*1.35,PI*.5)
	await essai.pas(15)
	await _bouton()
	var g := Galop.new()
	g.commencer(h,liste)
	g.limite = 570
	var visite := 0
	var arrets := [t.aller.size()-4,t.aller.size()-1,t.aller.size()-1+t.traversee.size()]
	var sortie := false
	ancienne = b.global_position
	essai.get_tree().physics_frame.connect(_continu)
	while not g.conduire(1.0/60):
		if e.revelation:
			g.relacher()
			await essai.pas(744)
			sortie = r.id=="m2_preuves" and r.traces.has("bab_jedid")
			g.dernier = b.global_position
		if mode=="--route3" and visite<3 and g.indice>=approche+arrets[visite]:
			g.relacher()
			if not await _visite(visite,0): break
			print("Étape en selle ",visite+1," à ",b.global_position)
			visite += 1
			g.dernier = b.global_position
		await essai.pas(1)
	g.relacher()
	essai.get_tree().physics_frame.disconnect(_continu)
	essai.voir(continu and (mode!="--route3" or sortie and visite==3 and r.id=="m2_retour"),"galop continu")
	print("Trajet ",mode," ",g.erreur," ",g.indice," ",g.duree," ",b.global_position)
	essai.voir(g.erreur.is_empty() and g.indice==liste.size(),"passages à cheval")

var ancienne: Vector3
var continu := true

func _continu() -> void:
	if ancienne.distance_to(b.global_position)>.6 or h.secours.fondu>0 or h.monture!=b:
		continu = false
	ancienne = b.global_position
