extends "res://foule/outils/marche_essai.gd"
## node outils/godot.mjs lancer res://foule/outils/essai_gestes.tscn 90
## Mesurer les gestes sur le squelette animé en vraie grandeur, puis les rencontres avec Barq.
func jouer() -> void:
	var f := get_tree().root.find_children("*", "Foule", true, false)[0] as Foule
	var h := Monde.heros as Heros
	var p := PassantFoule.new()
	# Évaluer les trois prises isolément, sans le veto des artisans voisins.
	add_child(p)
	p.preparer(f.gens.size(), {"profil": &"marchand"})
	var debut := Vector3(38, 12, -1.7)
	h.placer(debut - Vector3.RIGHT * 4.4, -PI/2)
	p.paraitre(debut, PI/2)
	p.etat = PassantFoule.Etat.PAUSE
	p.attente = 30
	p.poser(&"ecouter")
	for i in 30:
		await pas(1)
		p.vivre(1.0/60)
	# Les accessoires ne changent que dans la réserve. Le retour au repos
	# et le changement de distance ne doivent plus les faire disparaître.
	for metier: StringName in [&"epices", &"tapis", &"tissus"]:
		p.ranger()
		p.geste.equiper(metier)
		p.paraitre(debut, PI/2)
		p.etat = PassantFoule.Etat.PAUSE
		var outil := p.geste._objet
		var maille := outil.mesh
		var nom := p.geste._outil
		var accepte := p.geste.jouer(nom,1.5,4)
		var distance := 0.0
		var origine := Vector3.INF
		var continu := true
		for i in 150:
			await pas(1)
			p.vivre(1.0/60)
			continu = continu and outil.visible and outil.mesh == maille
			if i == 6:
				origine = outil.position
			if origine.is_finite():
				distance = maxf(distance,origine.distance_to(outil.position))
		voir("effort puis repos, outil conservé " + nom, accepte and continu and distance > .02 and p.geste.nom == &"",distance)
		voir("aucune répétition " + nom, not p.geste.jouer(nom,1.5,4),p.geste.dernier)
	p.ranger()
	p.geste.equiper()
	p.reparent(f)
	var b := Monde.barq
	b.set_physics_process(false)
	b.velocity = Vector3.ZERO
	b.global_transform = Transform3D(Basis(Vector3.UP,-PI/2), debut + Vector3(0,0,0.83))
	p.paraitre(debut + Vector3(0.75,0,0), PI)
	p.etat = PassantFoule.Etat.PAUSE
	p.attente = 10
	p.poser(&"attendre")
	f.gens.append(p)
	f._ecoules.resize(f.gens.size())
	await pas(18)
	if p.geste.nom!=&"caresse":
		print("Au cou ",b.to_local(p.position)," état ",p.etat," occupation ",p.lien.occupation," cheval ",p.lien.cheval," écart ",p.s_ecarte()," dernier ",p.geste.dernier)
		for autre in f.gens:
			if autre.geste.nom==&"caresse":
				print("Autre main ",autre.position)
	voir("main tendue vers Barq à l'arrêt", p.geste.nom == &"caresse" and p.geste.applique == p.geste.serie, p.geste.nom)
	p.ranger()
	p.paraitre(debut + Vector3(6,0,0.83), PI/2)
	p.etat = PassantFoule.Etat.PAUSE
	p.attente = 10
	b.velocity = Vector3.RIGHT * 9.0
	var ecart := 0.0
	var proche := INF
	for i in 55:
		b.global_position += b.velocity/60
		await pas(1)
		ecart = maxf(ecart,absf(p.global_position.z-debut.z-0.83))
		proche = minf(proche,a_plat(p.global_position,b.global_position))
	voir("trajectoire de Barq à 9 m/s, écart et distance minimale", ecart > 1.0 and proche > 0.8, [ecart,proche])
	p.ranger()
	f.gens.pop_back()
	p.queue_free()
	var enfant := PassantFoule.new()
	f.add_child(enfant)
	enfant.preparer(f.gens.size(), {"profil": &"fillette"})
	enfant.paraitre(debut + Vector3(1,0,1.9), -PI/2)
	enfant.etat = PassantFoule.Etat.PAUSE
	enfant.attente = 12.0
	f.gens.append(enfant)
	b.global_position = debut + Vector3(3.2,0,0.42)
	b.velocity = Vector3.RIGHT * 1.1
	var duree := 0.0
	var pas_suivis := 0.0
	var origine_enfant := enfant.global_position
	for i in 390:
		b.global_position += b.velocity/60
		await pas(1)
		if enfant.lien.suivi > 0:
			duree += 1.0/60
			pas_suivis = enfant.global_position.x - origine_enfant.x
	voir("un enfant le suit puis le laisse partir", duree > 1.0 and pas_suivis > 0.7 and pas_suivis < 2.7 * duree and enfant.lien.suivi <= 0, [duree,pas_suivis])
	enfant.ranger()
	f.gens.pop_back()
	enfant.queue_free()
