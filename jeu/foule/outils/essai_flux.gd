extends "res://foule/outils/photos_vie.gd"
## Même vue, même heure durant une minute de simulation, échantillonnée
## deux fois par seconde. Présences dans le champ et dans le tronçon.
func _ready() -> void:
	Engine.physics_ticks_per_second = 15
	_mesurer.call_deferred()

func _mesurer() -> void:
	await ouvrir(2)
	Monde.camera = cadre
	for n in jeu.get_children():
		if n!=foule and n!=Monde.heros and n!=Monde.barq:
			n.set_process(false)
			n.set_physics_process(false)
	var vue: Array = plan.get_value("cadrages","ruelle")
	for h in [9,10,13,17]:
		await installer("ruelle",h)
		cadre.fov = vue[2]
		cadre.look_at_from_position(_point(vue[0],Vector2.ZERO),_point(vue[1],Vector2.ZERO))
		var rue := foule.rues.ici(Monde.heros.position)
		if h==9 and "--trace" in OS.get_cmdline_user_args():
			for b in foule._proches:
				if absf(rue.ecart(b))<4 and b.distance_to(Monde.heros.position)<40:
					print("RUE ",b," départ ",foule._circulation.departs.get(b))
		var vus := {}
		var vide := 0
		var rue_vide := 0
		var total := 0
		var debout := 0
		var suite := ""
		for i in 120:
			var n := 0
			var ici := 0
			for p in foule.gens:
				if not p.visible:
					continue
				var d := p.position-Monde.heros.position
				if absf(rue.ecart(p.position))>rue.largeur*.56:
					continue
				if absf(d.dot(rue.axe))<16:
					ici += 1
				if d.length()<23 and cadre.is_position_in_frustum(p.position+Vector3.UP):
					n += 1
					vus[p.numero] = true
					if p.etat!=PassantFoule.Etat.MARCHE:
						debout += 1
			suite += str(n) if i%4==0 else ""
			vide += int(n==0)
			rue_vide += int(ici==0)
			total += n
			await pas(7+i%2)
		if rue_vide>0 or vide>0 or vus.size()<4:
			echecs += 1
		print("FLUX ",h," h rue vide ",rue_vide*.5," s, cadre vide ",vide*.5," s, moyenne ",snappedf(total/120.,.01),", réserve ",vus.size()," marche ",roundi(100.*(total-debout)/maxi(1,total)),"% ",suite)
	print("VERDICT flux ","OK" if not echecs else "ÉCHEC"," ",Time.get_ticks_msec()-debut," ms")
	get_tree().quit(int(echecs>0))
