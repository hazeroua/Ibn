extends RefCounted
const Recit := preload("res://recit/recit.gd")
const Galop := preload("res://recit/outils/galop.gd")
const Marche := preload("res://recit/outils/marche.gd")
var r: Recit
var h: Heros
var b: Barq
var essai: Node
var t: Dictionary
var arguments := OS.get_cmdline_user_args()
var avant := 0.0
const Contacts := preload("res://recit/outils/contacts.gd")
var controle: Contacts

func jouer(parent: Node, premier: int, nombre: int) -> void:
	essai = parent
	essai.get_tree().physics_interpolation = false
	if "--monde2" in arguments or "--reprises2" in arguments or "--priere2" in arguments:
		await _monde()
	else:
		await _seul()
	if not r:
		essai.voir(false,"ouverture de la deuxième mission")
		return
	h = Monde.heros as Heros
	b = Monde.barq as Barq
	essai.h = h
	essai.r = r
	t = r.lieux.ville.matin
	if "--lecon" in arguments or "--place" in arguments:
		controle = Contacts.new()
		controle.installer(r)
	if premier>0:
		for i in range(premier,premier+nombre):
			await _cavalier(i)
			if essai.erreurs: break
	elif "--priere2" in arguments:
		await _priere()
	elif "--reprises2" in arguments:
		await _reprises()
	elif "--budget2" in arguments:
		await _budget()
	elif "--lecon" in arguments:
		await _lecons()
	elif "--place" in arguments:
		await _place()
	elif "--trajet2" in arguments:
		await _trajet()
	else:
		await _matin()
	if controle:
		print("Contacts ",controle.passages," bras ",controle.bras," mains ",controle.mains," ",controle.pertes)
		essai.voir(controle.passages>0 and controle.bras>=0 and controle.mains>=0,"bras et mains séparés")
		essai.voir(controle.lignes<=2,"deux lignes")

func _seul(depart := "m2_matin") -> void:
	var menu := Menu.new()
	menu.demonstration = true
	menu.sauvegarde = essai.TEMPORAIRE
	essai.add_child(menu)
	for nom in ["terre","ville","cheval","heros"]:
		essai.add_child((load("res://%s/%s.tscn" % [nom,nom]) as PackedScene).instantiate())
	menu.jouer()
	await essai.pas(8)
	if "--budget2" in arguments:
		var lieu := preload("res://recit/lieux.gd").new()
		lieu.ouvrir(lieu.lire("mission1").etapes)
		h = Monde.heros as Heros
		h.placer(lieu.points.lecon_place,PI)
		await essai.pas(120)
		print("Héros seul (triangles et surfaces) ",essai._geometrie(h.corps))
		avant = await essai._temps()
	r = preload("res://recit/recit.tscn").instantiate()
	essai.add_child(r)
	menu.en_recit = true
	essai.voir(r.commencer(depart,menu),"charger la suite")
	await essai.pas(6)

func _monde() -> void:
	var jeu := preload("res://principal/principal.tscn").instantiate()
	jeu.reportage = true
	await essai.get_tree().process_frame
	essai.get_tree().root.add_child(jeu)
	essai.get_tree().current_scene = jeu
	var menu: Menu = jeu.get_node("Menu")
	menu.sauvegarde = essai.TEMPORAIRE
	while menu._charge:
		await essai.get_tree().process_frame
	jeu.ouvrir_histoire("m2_matin")
	while essai.get_tree().paused:
		await essai.get_tree().process_frame
	await essai.pas(8)
	r = jeu.get_node_or_null("Recit")
	if "--priere2" in arguments or "--reprises2" in arguments:
		# L'appel de l'horloge n'est reçu qu'une fois la foule en place.
		# Le nombre d'images de la mise en place dépend de la charge.
		var foule := jeu.get_node("Foule") as Foule
		for i in 200:
			if foule.ouverture.total>0: break
			await essai.get_tree().process_frame
		essai.voir(foule.ouverture.total>0,"foule prête avant l'appel")

func _ouvrir(nom: String) -> void:
	r.ouvrir(r.lire(nom))
	await essai.pas(10)
	essai.voir(r.id==nom,"accès "+nom)

func _bouton() -> void:
	Input.action_press(&"monter")
	await essai.pas(1)
	Input.action_release(&"monter")
	await essai.pas(5)

func _cavalier(i: int) -> void:
	await _ouvrir("m2_porte")
	var ecart := float(i-5.5)*.043
	h.placer(h.global_position+Vector3.BACK*ecart,PI+ecart)
	b.global_position += Vector3.RIGHT*ecart
	b.rotation.y += ecart*.48
	b.reset_physics_interpolation()
	await essai.pas(6)
	await _bouton()
	await _sortir(i)
	if essai.erreurs: return
	await essai.pas(190)
	await _bouton()
	essai.voir(h.etat==Heros.Etat.A_PIED,"descente de Barq")
	r.ouvrir(r.lire())
	await essai.pas(12)
	essai.voir(r.id=="m2_preuves" and not r.matin.carton and h.global_position.z>t.seuil[1],"recharger dehors")

func _sortir(i: int) -> void:
	essai.voir(h.monture==b and b.cavalier==h,"monter par la commande")
	if essai.erreurs: return
	var g := Galop.new()
	g.commencer(h,t.vers_porte)
	while not r.matin.sortie and not g.conduire(1.0/60):
		await essai.pas(1)
	g.relacher()
	print("Départ ",i," ",g.erreur," en %.2f s, %.2f s sous 3 m/s, à " % [g.duree,g.lent],b.global_position)
	essai.voir(g.erreur.is_empty() and r.matin.sortie and h.monture==b,"Bab Jedid à cheval")
	if not r.matin.sortie: return
	await essai.pas(4)
	essai.voir(r.id=="m2_revelation","hors les murs")
	r.avancer()
	await essai.pas(5)
	essai.voir(r.id=="m2_preuves" and h.is_physics_processing() and r.lire()==r.index and r.traces.has("bab_jedid"),"liberté et signet")

func _marcher(route: Array, vite := true) -> bool:
	var m := Marche.new()
	m.commencer(h,route,vite)
	while not m.conduire(1.0/60): await essai.pas(1)
	m.relacher()
	await essai.pas(9)
	print("Marche ",r.id," ",m.indice," ",h.global_position," ",m.erreur)
	essai.voir(m.erreur.is_empty(),"trajet à pied")
	return m.erreur.is_empty()

func _parler(choix := 0) -> void:
	r.avancer()
	await essai.pas(5)
	essai.voir(r.ligne>=0,"conversation "+r.id)
	var etape := r.id
	for i in 26:
		if r.id!=etape or r.ligne<0: break
		if not r.ecran.encre.options.is_empty():
			essai.voir(choix<r.ecran.encre.options.size(),"choix disponible")
			r.ecran.encre.selection = choix
		if controle:
			for j in (81 if etape=="m2_conteur" else 24):
				await essai.pas(1)
				controle.mesurer(r)
			if etape=="m2_conteur":
				essai.voir(r.matin.cercle.suivant==r.matin.cercle.PLACE.size(),"réactions du cercle")
		essai._verifier_vue()
		r.avancer()
		await essai.pas(5)
	essai.voir(etape!=r.id,"suite après "+etape)

func _matin() -> void:
	essai.voir(r.matin.carton,"carton du matin")
	r.avancer()
	if not await _marcher(t.vers_cour): return
	if not await _marcher(t.vers_nattes,false): return
	essai.voir(r.id=="m2_lecon" and not r.matin.remarque and r.proche,"place atteinte en silence")
	await _parler()
	if essai.erreurs: return
	if not await _marcher(t.vers_conteur): return
	await _parler()
	if essai.erreurs: return
	if not await _marcher(t.vers_maitre): return
	await _parler()
	if essai.erreurs: return
	if not await _marcher(t.vers_barq): return
	await _bouton()
	await _sortir(0)

func _lecons() -> void:
	for i in 3:
		await _ouvrir("m2_lecon")
		if not await _marcher(t.vers_nattes,i==1): return
		essai.voir(r.matin.remarque==(i==1),"bruit des pas")
		essai.voir(r.matin.cercle.babouches.porte,"pieds déchaussés")
		if i==1:
			essai.voir(r.matin.cercle.babouches.chute>=0,"babouche tombée")
			await essai.pas(140)
		await _parler(i)
		essai.voir(r.id=="m2_conteur","sortie de la leçon")
		print("Réponse ",i+1," à la leçon")
func _place() -> void:
	await _ouvrir("m2_conteur")
	if not await _marcher(t.vers_conteur.slice(5)): return
	await _parler()
	essai.voir(r.traces.has("peur"),"souvenir du conteur")
	for i in 3:
		if i>0: await _ouvrir("m2_envoi")
		if not await _marcher(t.vers_maitre if i==0 else t.vers_maitre.slice(2)): return
		await _parler(i)
		essai.voir(r.traces.has("crottins")==(i==1) and r.traces.has("rumeur"),"trace de la réponse")
		r.ouvrir(r.lire())
		await essai.pas(8)
		essai.voir(r.id=="m2_barq" and r.traces.has("crottins")==(i==1),"réponse enregistrée")
		print("Réponse ",i+1," sur la place")
func _trajet() -> void:
	await _ouvrir("m2_conteur")
	if not await _marcher(t.vers_conteur.slice(5)): return
	await _parler()
	if not await _marcher(t.vers_maitre): return
	await _parler()
	if not await _marcher(t.vers_barq): return
	await _bouton()
	essai.voir(b.cavalier==h,"monter")
	await essai.pas(65)
	essai.voir(r.id=="m2_porte","sortie en selle")
	await _bouton()
	essai.voir(h.etat==Heros.Etat.A_PIED and r.matin.guide.cible().distance_to(b.global_position)<2,"retrouver Barq")
	await _bouton()
	essai.voir(h.monture==b,"remonter après une halte")
func _budget() -> void:
	await _ouvrir("m2_lecon")
	h.placer(_pos(t.vers_nattes.back()),PI)
	await essai.pas(20)
	for i in 7: r.avancer()
	await essai.pas(76)
	essai.voir(r.ligne==6,"choix de la leçon")
	var c := r.matin.cercle
	var table: Vector2i = essai._geometrie(h.corps)+essai._geometrie(c.babouches)
	for id: String in c.ECOLE:
		table += essai._geometrie(c.gens[id])
	print("Leçon (héros, élèves, maître, paire) ",table)
	print("Pas médian avant et pendant la leçon ",avant," puis ",await essai._temps()," ms")
	await _ouvrir("m2_conteur")
	h.placer(_pos(t.vers_conteur.back()),-PI*.5)
	await essai.pas(20)
	r.avancer()
	await essai.pas(60)
	table = essai._geometrie(h.corps)
	for id: String in c.PLACE:
		table += essai._geometrie(c.gens[id])
	print("Place (héros, auditeurs, conteur) ",table)

func _pos(v: Array) -> Vector3:
	return Vector3(v[0],Monde.SOL_TUNIS+.1,v[1])

func _priere() -> void:
	await _ouvrir("m2_lecon")
	h.placer(_pos(t.vers_nattes.back()),PI)
	await essai.pas(20)
	# À la réponse, l'écran attend. L'appel rend le contrôle au joueur.
	for i in 7: r.avancer()
	await essai.pas(10)
	essai.voir(r.ligne==6 and not r.ecran.encre.options.is_empty(),"choix de Younes")
	Heure.regler(Heure.PRIERES[&"dhuhr"]-.00001)
	await essai.pas(16)
	essai.voir(r.matin.attente and h.is_physics_processing(),"attente libre")
	# Laisser l'assemblée accomplir ses deux séquences entières. Seule
	# l'horloge de cet essai tourne plus vite pendant l'attente.
	var avant_attente := Engine.time_scale
	Engine.time_scale = 3
	var temps := 0
	var en_priere := false
	while r.matin.attente and temps<190:
		await essai.pas(20)
		en_priere = en_priere or h.salle.temps==PriereFoule.Temps.PRIE
		temps += 1
	Engine.time_scale = avant_attente
	essai.voir(en_priere and h.salle.temps!=PriereFoule.Temps.PRIE,"prière entière")
	essai.voir(r.matin.cercle.eleves and r.ligne<0 and h.is_physics_processing(),"la classe revient sans forcer le retour")
	r.avancer()
	await essai.pas(15)
	essai.voir(r.ligne==6 and r.ecran.encre.options.size()==3 and r.matin.cercle.assis,"même réponse après la prière")
	print("Retour de la leçon après ",temps," s")

func _reprises() -> void:
	for nom: String in r.Matin.ETAPES.slice(0,6):
		await _ouvrir(nom)
		var place := h.global_position
		var rang := r.lire()
		essai.voir(rang==r.index,"signet "+nom)
		r.ouvrir(rang)
		await essai.pas(8)
		essai.voir(r.id==nom and place.distance_to(h.global_position)<.4,"reprise "+nom)
		if r.matin.carton: r.avancer()
		print("Reprise ",nom," ",place)
	await _ouvrir("m2_conteur")
	if not await _marcher(t.vers_conteur.slice(5)): return
	essai.voir(r.proche,"cercle à portée")
	if not await _marcher(t.vers_maitre.slice(0,2)): return
	r.avancer()
	essai.voir(not r.proche and r.ligne<0 and r.ecran.repere.visible,"quitter le cercle")
	if not await _marcher(t.vers_conteur.slice(5)): return
	essai.voir(r.proche,"retrouver le cercle")
	await _ouvrir("m2_lecon")
	h.placer(_pos(t.vers_nattes.back()),PI)
	await essai.pas(14)
	r.avancer()
	r.avancer()
	r.avancer()
	await essai.pas(5)
	essai.voir(r.ligne==2 and r.matin.cercle.assis,"leçon assise")
	Heure.regler(Heure.PRIERES[&"dhuhr"]-.00001)
	await essai.pas(16)
	essai.voir(r.matin.attente and not r.matin.cercle.eleves and r.ligne<0,"priorité à la prière")
	r.avancer()
	essai.voir(h.is_physics_processing() and h.etat==Heros.Etat.A_PIED and r.ligne<0,"liberté pendant la prière")
	var menu := r.menu
	var titre: String = r.donnees.mission2.titre
	menu.ouvrir()
	menu._action(3)
	menu._action(2)
	var arbre: SceneTree = essai.get_tree()
	await arbre.scene_changed
	var jeu := arbre.current_scene
	menu = jeu.get_node("Menu")
	menu.sauvegarde = essai.TEMPORAIRE
	while menu._charge: await arbre.process_frame
	h = Monde.heros as Heros
	essai.h = h
	essai.voir(arbre.paused and not jeu.has_node("Recit"),"abandon de la leçon")
	essai.voir(menu._page.choix.front()=="Reprendre" and menu._page.get("mission")==titre,"titre de la mission")
	menu._action(0)
	while arbre.paused: await arbre.process_frame
	await essai.pas(8)
	r = jeu.get_node_or_null("Recit")
	essai.r = r
	essai.voir(r!=null and r.id=="m2_lecon" and r.matin.cercle.eleves,"reprise après abandon")
