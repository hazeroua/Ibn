extends RefCounted
## Chaque marcheur examine son couloir à 10 Hz. Pour deux trajectoires
## opposées, prendre sa droite donne deux directions monde opposées.
func prevoir(f: Foule, tour: int) -> void:
	for i in range(tour%6,f.gens.size(),6):
		var p := f.gens[i]
		if p.etat!=PassantFoule.Etat.MARCHE or p.protege() or p._fuite_reste>0 or p.corps.equilibre._impact>0:
			continue
		var vitesse := p.velocity*Vector3(1,0,1)
		var proche := 1.1
		var danger: PassantFoule
		var distance := 0.0
		for g in f.gens:
			if p==g or not g.visible or g.protege():
				continue
			var r := g.global_position-p.global_position
			if r.length_squared()>16 or absf(r.y)>1.35:
				continue
			r.y = 0
			var u := g.velocity*Vector3(1,0,1)-vitesse
			var t := -r.dot(u)/maxf(0.001,u.length_squared())
			if t<=0 or t>=proche:
				continue
			var d := (r+t*u).length_squared()
			if d<0.5625:
				proche = t
				danger = g
				distance = d
		if not danger:
			continue
		if not p._proche:
			p._frein = 0.16
			p._attendre = proche<0.46
			continue
		if distance<0.4356:
			p.corps.equilibre.effacer(p.corps,danger.global_position-p.global_position)
		var v := danger.velocity*Vector3(1,0,1)
		if p._dernier_ecart<=0:
			p._fuite_cote = -1.0
		p.contourner(danger.global_position,v,0.75,1.1,1.18,true)
