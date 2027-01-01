extends SceneTree
## Après fabriquer_relief et fabriquer_semis, avant fabriquer_lieux et fabriquer_navigation.
## Le tirage des champs du pays reste ainsi indépendant des routes ajoutées.
const Piste := preload("res://terre/outils/piste.gd")
const Geo := preload("res://terre/outils/geo.gd")
const DOSSIER := "res://terre/donnees/"
const PAS := DonneesRelief.PAS
const N := DonneesRelief.COTE
const DEMI := DonneesRelief.DEMI
var route := Piste.new()
var lieu := route.lieu
var relief: DonneesRelief
var plantes: DonneesSemis
var hasard := RandomNumberGenerator.new()
var geo := Geo.new()
var sommets := PackedInt32Array()


func _initialize() -> void:
	hasard.seed = 1873
	relief = load(DOSSIER+"relief.res")
	plantes = load(DOSSIER+"semis.res")
	if relief.get_meta(&"piste", &"") == lieu.cle:
		push_error("Refaire d'abord le relief et les semis d'origine.")
		quit(1)
		return
	relief.set_meta(&"piste", lieu.cle)
	_modeler()
	_normales()
	_semer()
	_voir()
	preload("res://terre/outils/enraciner.gd").ajuster(plantes,relief)
	var ok := ResourceSaver.save(relief, DOSSIER+"relief.res", ResourceSaver.FLAG_COMPRESS) == OK
	ok = ok and ResourceSaver.save(plantes, DOSSIER+"semis.res", ResourceSaver.FLAG_COMPRESS) == OK
	print("Route ", route.longueur, " m, rayon ", route.rayon, " m, écriture ", ok)
	quit(0 if ok else 1)


## Hermite à pentes communes, raccord horizontal aux sommets et sur la place.
func _pente(i: int) -> float:
	var p := lieu.profil
	if i == 0 or i == p.size()-1:
		return 0
	var a := p[i] - p[i-1]
	var b := p[i+1] - p[i]
	if a.y*b.y <= 0:
		return 0
	return (a.y+b.y)/(a.x+b.x)


func _niveau(s: float) -> float:
	var p := lieu.profil
	for i in p.size()-1:
		var a := p[i]
		var b := p[i+1]
		if s <= b.x:
			var k := (b.x-a.x)/3
			return bezier_interpolate(a.y, a.y+k*_pente(i), b.y-k*_pente(i+1), b.y, (s-a.x)/(b.x-a.x))
	return p[-1].y


func _modeler() -> void:
	var cadre := Rect2(route.points[0], Vector2.ZERO)
	for p in route.points:
		cadre = cadre.expand(p)
	cadre = cadre.grow(lieu.replat + 23)
	for j in range(floori((cadre.position.y+DEMI)/PAS), ceili((cadre.end.y+DEMI)/PAS)):
		for i in range(floori((cadre.position.x+DEMI)/PAS), ceili((cadre.end.x+DEMI)/PAS)):
			var p := Vector2(i,j)*PAS - Vector2.ONE*DEMI
			var q := route.projection(p)
			if not route.dedans(p,q) or Geo.distance_mur(p.x,p.y) < lieu.rempart.x:
				continue
			# Les maisons déjà plantées gardent aussi leurs appuis.
			var bati := false
			for m in Geo.MAISONS:
				if p.distance_to(Vector2(m.x,m.y)) < 12:
					bati = true
			if bati:
				continue
			var k := j*N+i
			sommets.append(k)
			var r := p.distance_to(route.centre)
			var s := q.x
			var d := absf(q.y)
			var bord := d - route.largeur(s)
			var ancien := relief.hauteurs[k]
			var talus := smoothstep(lieu.raccord.y, lieu.raccord.z+11, s)
			var largeur := lerpf(lieu.raccord.x-0.8, lieu.emprise-3, talus)
			var h := _niveau(s)
			# Au pli, prolonger l'épaule sud devant la ligne de vue.
			var epaule := smoothstep(lieu.pli.x,lieu.pli.y,s)*smoothstep(lieu.pli.z,lieu.pli.y,s)*smoothstep(1,21,q.y)
			var fond := sin(q.y*0.36)*1.1 + 0.21*q.y + lieu.oued
			var lit := smoothstep(5.2, 0.5, absf(s-fond))
			var flanc := ancien + 3.3 * epaule - lit*0.62
			var portee := lerpf(0.0, 0.72, epaule)
			var poids := smoothstep(largeur,5.6,d)
			h += 2.4*epaule + 0.12*smoothstep(0,2.4,bord) + 0.07*sin(s*0.1)*smoothstep(4,8,d)
			h -= 0.125*smoothstep(12,0,absf(s-lieu.oued)) + lit*0.43*smoothstep(4,12,d)
			h = lerpf(ancien, lerpf(flanc, h, maxf(poids,portee)), smoothstep(largeur,largeur-6,d))
			h = lerpf(ancien,h,smoothstep(lieu.rempart.y,lieu.rempart.z,Geo.distance_mur(p.x,p.y)))
			h = lerpf(h,lieu.profil[-1].y,smoothstep(lieu.replat+18,lieu.replat,r))
			# Dos du vallon derrière le gué. Les deux lèvres remontent hors de la voie.
			var levre := smoothstep(lieu.dos.x,lieu.dos.y,s)*smoothstep(lieu.dos.z,lieu.dos.y,s)
			h += levre*smoothstep(4,23,q.y)*smoothstep(42,27,d)*9.4
			h += smoothstep(4,9,d)*smoothstep(25,11,d)*smoothstep(110,80,r)*smoothstep(29,48,r)*0.82
			var distance := (p-route.centre-lieu.oratoire).length()
			h += lieu.butte.z*smoothstep(lieu.butte.y,lieu.butte.x,distance)*smoothstep(-12.9,-15.9,p.x-route.centre.x)
			relief.hauteurs[k] = h
			var sol := relief.sols.get_pixel(i,j)
			var piste := minf(sol.r*17-4, bord)
			var champ := minf(sol.g*17-4, piste-0.8)
			for f in lieu.champs:
				var u := q.y * signf(f.z)
				var v := s + 0.18*q.y + sin(q.y*0.31)
				var bordure := minf(minf(v-f.x,f.y-v),absf(f.z)-u+1.6*sin(s*0.19))
				if u >= 0 and bordure > -1:
					champ = minf(bordure, piste + 0.42)
					sol.b8 = int(f.w)
					sol.a8 = int(f.w < 64)
			if absf(s-fond) < 5 and d < largeur:
				champ = -4
				piste = minf(piste,absf(s-fond)-1.4)
			if r < lieu.replat:
				champ = -4
				sol.b8 = 0
				piste = minf(piste,_place(p-route.centre))
			sol.r = clampf((piste+4)/17,0,1)
			sol.g = clampf((champ+4)/17,0,1)
			relief.sols.set_pixel(i,j,sol)


func _place(p: Vector2) -> float:
	var d := minf((p-lieu.puits).length()-6.5, (p-lieu.aire).length()-6.1)
	for m: Array in lieu.maisons:
		var q := Vector2(m[0],m[1])
		var v := (p-q).rotated(m[2]).abs() - Vector2(m[3],m[5])*0.5
		d = minf(d, maxf(v.x,v.y)-1.35)
		d = minf(d, p.distance_to(Geometry2D.get_closest_point_to_segment(p, q, q*Vector2(0.7,0.2)))-1.55)
	for q: Vector2 in [lieu.four,lieu.moulin,lieu.oratoire,lieu.puits]:
		d = minf(d,p.distance_to(Geometry2D.get_closest_point_to_segment(p,q,Vector2.ZERO))-2.3)
	for e: Vector3 in lieu.etals.values():
		d = minf(d,p.distance_to(Vector2(e.x,e.y))-3)
	var local := lieu.priere().basis.inverse() * Vector3(p.x-lieu.oratoire.x,0,p.y-lieu.oratoire.y)
	d = minf(d,maxf(absf(local.x)-5.9,absf(local.z)-5.5))
	return minf(d,Vector2(p.x*0.56,p.y-2.0).length()-10.2+0.74*sin(p.x*0.62+p.y*0.31))


func _normales() -> void:
	var h := relief.hauteurs
	var tuiles := {}
	for k in sommets:
		var i := k%N
		var j := k/N
		tuiles[Vector2i(i/64,j/64)] = true
		var n := Vector3(h[k-1]-h[k+1],2*PAS,h[k-N]-h[k+N]).normalized()
		var a := relief.normales.get_pixel(i,j)
		a.r8 = roundi(127+127*signf(n.x)*sqrt(absf(n.x)))
		a.g8 = roundi(127+127*signf(n.z)*sqrt(absf(n.z)))
		var c := 0.25*(h[k-7]+h[k+7]+h[k-7*N]+h[k+7*N])-h[k]
		a.b8 = roundi(127+127*c/(1.5+absf(c)))
		relief.normales.set_pixel(i,j,a)
		if i%2 == 0 and j%2 == 0:
			var m := geo.milieu(i*PAS-DEMI,j*PAS-DEMI,h[k],Vector2(n.x,n.z).length()/n.y)
			relief.milieux.set_pixel(i/2,j/2,m)
	for tuile: Vector2i in tuiles:
		var bornes := Vector2(INF,-INF)
		for j in range(tuile.y*64,tuile.y*64+65):
			for i in range(tuile.x*64,tuile.x*64+65):
				bornes.x = minf(bornes.x,h[j*N+i])
				bornes.y = maxf(bornes.y,h[j*N+i])
		relief.bornes[tuile.y*32+tuile.x] = bornes


func _retirer(p: Vector2) -> bool:
	var q := route.projection(p)
	if not route.dedans(p,q):
		return false
	if p.distance_to(route.centre) < lieu.replat+22:
		return true
	return absf(q.y) < lerpf(lieu.raccord.x-0.2,lieu.emprise,smoothstep(lieu.raccord.y,lieu.raccord.z,q.x))


func _semer() -> void:
	for nom in plantes.places:
		var t := plantes.places[nom]
		var reste := PackedFloat32Array()
		for i in range(0,t.size(),12):
			if not _retirer(Vector2(t[i+3],t[i+11])):
				reste.append_array(t.slice(i,i+12))
		plantes.places[nom] = reste
	for cle: StringName in [&"troncs",&"coins",&"haltes"]:
		var reste := PackedVector4Array()
		for v: Vector4 in plantes.get(cle):
			if not _retirer(Vector2(v.x,v.z)):
				reste.append(v)
		plantes.set(cle,reste)
	_poser(&"olivier_a",route.point(lieu.solitaire.x,lieu.solitaire.y),1.69,1.8)
	for v in lieu.oliviers:
		_poser(&"olivier_b",route.centre+v,1.57 if v.x>0 else 1.74,v.x)
	for v in lieu.figuiers:
		_poser(&"figuier",route.centre+v,1.52,v.y)
	for i in lieu.bosquet.size():
		var v := lieu.bosquet[i]
		var p := route.point(v.x,v.y)
		_poser(&"caroubier" if i%3 else &"olivier_a",p,v.z,v.x)
		if i%2:
			_poser(&"lentisque_c",p+Vector2(1.7,1.2),1.25,v.y)
	# Murs de champs, deux retours au moulin et à l'aire.
	for v: Vector3 in [Vector3(-19,18,0.07),Vector3(28,5,0.03),Vector3(26,-9,0.15)]:
		for i in 4:
			var p := Vector2(v.x,v.y)+Vector2.from_angle(v.z)*(i-1.5)*2.96
			_poser(&"muret",route.centre+p,1.02,-v.z)
	var s := lieu.muret.x
	while s < lieu.muret.y:
		var p := route.point(s,lieu.muret.z+0.34*sin(s*0.15))
		var t := route.tangente(s)
		var dy := _h(p+t*1.45)-_h(p-t*1.45)
		if absf(s-lerpf(lieu.muret.x,lieu.muret.y,0.63)) > 2.8:
			_poser(&"muret",p,1.0,atan2(-t.y,t.x),atan(dy/2.9))
		else:
			_eboulis(p,5)
		s += 2.93
	for i in 42:
		var d := hasard.randf_range(-32,32)
		if absf(d)>6:
			_eboulis(route.point(lieu.oued+sin(d*0.36)*1.1+d*0.21,d),3)
	# Quelques buissons gardés en bouquets, jamais à cadence fixe.
	for f in lieu.champs:
		var p := route.point(f.x+4,f.z*0.93)
		_poser(&"lentisque_a",p,0.95,f.x)
		_eboulis(p,3)
	_silhouettes()


func _eboulis(p: Vector2, n: int) -> void:
	for i in n:
		var v := p + Vector2.from_angle(hasard.randf()*TAU)*hasard.randf()
		_poser(&"pierre_a" if i%2 else &"pierre_b",v,hasard.randf_range(0.55,1.25),hasard.randf()*TAU)


func _h(p: Vector2) -> float:
	return relief.hauteur(p.x,p.y)


func _poser(nom: StringName, p: Vector2, taille: float, angle: float, pente := 0.0) -> void:
	var b := (Basis(Vector3.UP,angle)*Basis(Vector3.BACK,pente)).scaled(Vector3.ONE*taille)
	if nom==&"caroubier":
		b = b.scaled(Vector3(1.48,1.03,1.48))
	var y := _h(p) - (0.03 if String(nom).begins_with("pierre") else 0.07)*taille
	plantes.places[nom].append_array([b.x.x,b.y.x,b.z.x,p.x,b.x.y,b.y.y,b.z.y,y,b.x.z,b.y.z,b.z.z,p.y])
	if nom in [&"olivier_a",&"olivier_b",&"figuier",&"caroubier"]:
		var rayon := 0.2 if nom==&"figuier" else (0.4 if nom==&"caroubier" else 0.36)
		plantes.troncs.append(Vector4(p.x,y,p.y,rayon*taille))
		# Gonfler le coeur des houppiers avec des bouquets de feuilles du catalogue.
		if p.distance_to(route.centre)<lieu.replat or nom==&"caroubier":
			var figue := nom==&"figuier"
			for i in 3:
				var a := angle+i*TAU/3
				var d := Vector2.from_angle(a)*taille*(0.46 if figue else 0.94)
				var c := Basis(Vector3.UP,a).scaled(Vector3(1.12,0.71,0.91)*taille*(0.74 if figue else 1.0))
				var h := y+taille*((1.06 if figue else 1.83)+0.21*sin(a))
				plantes.places[&"lentisque_c"].append_array([c.x.x,c.y.x,c.z.x,p.x+d.x,c.x.y,c.y.y,c.z.y,h,c.x.z,c.y.z,c.z.z,p.y+d.y])


## Garder les couleurs tirées pour chaque arbre lointain, sans décaler le hasard.
func _silhouettes() -> void:
	var fichier := DOSSIER+"silhouettes.res"
	var ancien := load(fichier) as ArrayMesh
	var a := ancien.surface_get_arrays(0)
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var k := 0
	for i in range(0,a[Mesh.ARRAY_VERTEX].size(),4):
		var pied: Vector3 = a[Mesh.ARRAY_VERTEX][i]
		if not _retirer(Vector2(pied.x,pied.z)):
			_image(st,k,pied,a[Mesh.ARRAY_TEX_UV2][i],a[Mesh.ARRAY_COLOR][i])
			k += 4
	for p in lieu.oliviers:
		var q := route.centre+p
		var taille := 1.57 if p.x>0 else 1.74
		_image(st,k,Vector3(q.x,_h(q)-0.07*taille,q.y),Vector2(2.6,4.4)*taille,Color(0.6,0.4,0.2))
		k += 4
	var e := ResourceSaver.save(st.commit(),fichier,ResourceSaver.FLAG_COMPRESS)
	print("Silhouettes ",error_string(e))


func _image(st: SurfaceTool, k: int, p: Vector3, taille: Vector2, ton: Color) -> void:
	for coin: Vector2 in [Vector2.ZERO,Vector2.RIGHT,Vector2.ONE,Vector2.DOWN]:
		st.set_color(ton)
		st.set_uv(coin)
		st.set_uv2(taille)
		st.add_vertex(p)
	for i: int in [0,1,2,0,2,3]:
		st.add_index(k+i)


func _voir() -> void:
	var pente := 0.0
	for i in range(10,floori(route.longueur)):
		var valeur := absf(_h(route.point(i))-_h(route.point(i-1)))
		pente = maxf(pente,valeur)
	print("Pente maximale ",pente)
	var tour := lieu.priere()*lieu.tour
	for s: float in [625,781,795,800,875,915,960,1030,1100,1155]:
		var p := route.point(s)
		var cible := Vector2(tour.x,tour.z)
		var marge := INF
		for i in range(1,500):
			var t := i/500.0
			marge = minf(marge,lerpf(_h(p)+3,_h(cible)+tour.y,t)-_h(p.lerp(cible,t)))
		print("Tour à ",p.distance_to(cible)," m, dégagement ",marge)
