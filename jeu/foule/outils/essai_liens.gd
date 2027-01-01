extends "res://foule/outils/marche_essai.gd"
## node outils/godot.mjs lancer res://foule/outils/essai_liens.tscn 400
## Le même souk à 30 pas/s pendant 300 secondes. --saboter doit faire échouer le contrôle.
const Etat := PassantFoule.Etat
const HZ := 30
var f: Foule
var h: Heros
var tours := 0
var contacts := 0
var blocages := 0
var bloques := 0
var repetitions := 0
var gestes := 0
var identiques := 0
var reponses := 0
var ecarts := 0
var couples := 0
var minimum := INF
var pire := 0
var distance := 0.0
var cas: Array[Temoin] = []
var effectif := 0
var actifs := PackedInt32Array()
var positions := PackedVector3Array()
var ancien := Vector3.ZERO
var immobile := 0

class Temoin:
	var geste := &""
	var serie := 0
	var reponse := &""
	var nombre := 0
	var origine := Vector3.ZERO
	var arret := 0
	var fuit := false
	var discute := false

func jouer() -> void:
	f = get_tree().root.find_children("*", "Foule", true, false)[0] as Foule
	h = Monde.heros as Heros
	# L'ouverture rend la main par tranches de temps réel. Tant qu'elle
	# dure, le héros peut heurter une capsule mais la foule ne la déplace pas.
	var frames := 0
	while not f._pret and frames<240:
		await get_tree().process_frame
		frames += 1
	print("Ouverture de la foule, images supplémentaires ",frames)
	if not f._pret:
		voir("foule prête avant le choc",false,frames)
		return
	await _courir()
	if "--bref" in OS.get_cmdline_user_args():
		return
	Engine.physics_ticks_per_second = HZ
	for p in f.gens:
		cas.append(Temoin.new())
	actifs.resize(cas.size())
	positions.resize(cas.size())
	ancien = h.global_position
	var droite := true
	var but := Vector3(51, 12, -1.65)
	Input.action_press(&"avancer")
	for i in HZ * 300:
		if i % (12 * HZ) == 0:
			Input.action_press(&"courir")
		elif i % (12 * HZ) == 4 * HZ:
			Input.action_release(&"courir")
		if a_plat(h.global_position, but) < 1.3 or immobile > HZ:
			droite = not droite
			but = Vector3(51 if droite else 22, 12, -1.9 + hasard.randf_range(-0.57,0.57))
		# Comme un joueur, viser le passage au sud de Barq stationné dans l'allée.
		var cheval := Monde.barq.global_position
		var sens := 1.0 if droite else -1.0
		var devant := (cheval.x - h.global_position.x) * sens
		if devant > -0.8 and devant < 5.0 and absf(cheval.z-but.z) < 2.0:
			viser(cheval + Vector3(sens * 0.96, 0, -2.35))
		else:
			viser(but)
		await get_tree().physics_frame
		_mesurer()
		tours += 1
		if i % 1800 == 1799:
			print("Minute ", (i+1)/1800.0, " distance ", roundi(distance), " m, traversées ", contacts, " blocages ", bloques)
	lacher()
	voir("durée et distance en mètres", tours == HZ*300 and distance > 240, [tours/float(HZ), distance])
	voir("réactions au galop, répétitions immédiates", identiques == 0, [reponses, identiques])
	voir("gestes commencés, répétitions immédiates hors métiers", gestes > 20 and repetitions == 0, [gestes, repetitions])
	voir("écarts et rencontres spontanées", ecarts > 0 and couples > 0, [ecarts, couples])
	voir("traversées, distance minimale entre axes en mètres", contacts == 0, [contacts, minimum])
	voir("blocages du héros de 1 s, marcheurs de 5 s, pire immobilité en s", blocages == 0 and bloques == 0, [blocages, bloques, pire/float(HZ)])

## Approche dans l'axe en courant. Mesurer la première pose effectivement appliquée
## au squelette et le déplacement transversal, indépendamment de la demande d'écart.
func _courir() -> void:
	var p := PassantFoule.new()
	f.add_child(p)
	p.preparer(f.gens.size(), {"profil": &"marchand"})
	f.gens.append(p)
	f._ecoules.resize(f.gens.size())
	var debut := Vector3(38,12,-1.7)
	h.placer(debut - Vector3.RIGHT * 3.55, -PI/2)
	p.paraitre(debut, PI/2)
	p.etat = Etat.PAUSE
	p.attente = 5.0
	p.poser(&"attendre")
	var premier := INF
	var ecart := 0.0
	var proche := INF
	var delai := INF
	Input.action_press(&"avancer")
	Input.action_press(&"courir")
	for i in 78:
		viser(debut + Vector3.RIGHT * 6)
		await get_tree().physics_frame
		if p.corps.equilibre._impact>0 and not sabote:
			premier = minf(premier, (i+1)/60.0)
		ecart = maxf(ecart, a_plat(p.global_position,debut))
		if ecart > 0.04:
			delai = minf(delai, (i+1)/60.0)
		proche = minf(proche, a_plat(h.global_position, p.global_position))
	lacher()
	voir("choc puis reprise en s", premier<1 and delai>premier and delai<premier+0.4, [premier, delai])
	voir("pas de rattrapage, contact solide en m", ecart>0.15 and proche>=0.58 and proche<0.61, [ecart, proche, h.global_position])
	p.ranger()
	f.gens.pop_back()
	p.queue_free()

func _mesurer() -> void:
	var pas_reel := a_plat(h.global_position, ancien)
	distance += pas_reel
	ancien = h.global_position
	immobile = immobile + 1 if pas_reel < 0.008 else 0
	if immobile == HZ:
		blocages += 1
		if blocages < 4:
			for k in h.get_slide_collision_count():
				var choc := h.get_slide_collision(k)
				print("Héros ", ancien, " obstacle ", choc.get_collider().name, " normale ", choc.get_normal())
	effectif = 0
	for i in f.gens.size():
		var p := f.gens[i]
		var c := cas[i]
		if p.etat == Etat.RESERVE:
			c.arret = 0
			c.reponse = &""
			c.geste = &""
			continue
		var q := p.global_position
		# Tri par abscisse, puis test exact sur tous les voisins possibles à chaque pas.
		var j := effectif
		while j > 0 and positions[j-1].x > q.x:
			positions[j] = positions[j-1]
			actifs[j] = actifs[j-1]
			j -= 1
		positions[j] = q
		actifs[j] = i
		effectif += 1
		if c.nombre != p.lien.reponses:
			reponses += 1
			if c.reponse != &"" and c.reponse == p.lien.dernier:
				identiques += 1
			c.reponse = p.lien.dernier
			c.nombre = p.lien.reponses
		if c.serie != p.geste.serie:
			if p.etat != Etat.VENDEUR:
				gestes += 1
				if c.geste == p.geste.dernier:
					repetitions += 1
					if repetitions <= 3:
						print("Geste répété ", c.geste, " ", i, " ", p.etat)
				c.geste = p.geste.dernier
			c.serie = p.geste.serie
		if not c.discute and p.lien.partenaire and p.lien.meneur:
			couples += 1
		c.discute = p.lien.partenaire != null
		if not c.fuit and p._fuite_reste > 0:
			ecarts += 1
		c.fuit = p._fuite_reste > 0
		if p.etat != Etat.MARCHE or a_plat(c.origine,q) > 0.28:
			c.origine = q
			c.arret = 0
		else:
			c.arret += 1
			pire = maxi(pire, c.arret)
			if c.arret == 5 * HZ:
				bloques += 1
				if bloques < 6:
					print("Arrêt ", i, " ", q, " vers ", p.agent.target_position, " vitesse ", p.velocity)
		var d := a_plat(q, ancien)
		if d < 0.54 and absf(ancien.y-q.y) < 1.0:
			contacts += 1
	for i in effectif:
		var j := i+1
		while j < effectif and positions[j].x - positions[i].x <= maxf(0.55, minimum):
			var a := positions[i]
			var b := positions[j]
			if absf(a.y-b.y) < 1.0:
				var d := a_plat(a, b)
				minimum = minf(minimum, d)
				if d < 0.53:
					contacts += 1
					if contacts < 3:
						print("Intersection ", actifs[i], " ", actifs[j], " ", a, " ", b)
			j += 1
