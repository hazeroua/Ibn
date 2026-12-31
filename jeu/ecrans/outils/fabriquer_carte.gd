extends SceneTree
## node outils/godot.mjs script res://ecrans/outils/fabriquer_carte.gd
## Trois planches à l'échelle. Seule la fabrication interroge le relief et Geo.

const Geo := preload("res://terre/outils/geo.gd")
const Plan := preload("res://ville/outils/plan_tunis.gd")
const MondeJeu := preload("res://commun/monde.gd")
const Peintre := preload("res://ecrans/outils/miniatures.gd")
var p := Peintre.new()
var geo := Geo.new()
var hasard := RandomNumberGenerator.new()
var relief: DonneesRelief


func _initialize() -> void:
	hasard.seed = 1347
	relief = load("res://terre/donnees/relief.res")
	_atlas()
	_ville()
	_pays()
	quit()


func _tirer(nom: String, l: int, h: int, cadre: String) -> void:
	var svg := '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="%s">' % [l,h,cadre]
	svg += '<g stroke-linecap="round" stroke-linejoin="round">'+"".join(p.traits)+"</g></svg>"
	p.traits.clear()
	var image := Image.new()
	if image.load_svg_from_string(svg) != OK:
		push_error(nom)
		return
	if nom == "pays":
		image.convert(Image.FORMAT_RGB8)
	print(nom, " ", image.get_size(), " ", error_string(image.save_png("res://ecrans/"+nom+".png")))


func _chemin(ligne: PackedVector2Array) -> String:
	var s := "M"
	for v in ligne:
		s += "%.2f %.2f " % [v.x,v.y]
	return s


func _atlas() -> void:
	for i in 40:
		p.esquisse = i>=20
		p.poser(100+i%5*200,100+i/5*200)
		if i%20<18:
			p.peindre(i%20)
		else:
			_eau(i%20==18)
		p.fin()
	p.esquisse = false
	_tirer("miniatures",1280,2048,"0 0 1000 1600")


func _eau(lac: bool) -> void:
	var lieu := MondeJeu.LIEUX[&"lac" if lac else &"sebkha"]
	var rayon := 220.0 if lac else 300.0
	var courbe := PackedVector2Array()
	for i in 160:
		var u := Vector2.from_angle(TAU*i/160.0)
		var a := 0.0
		var b := rayon
		for j in 14:
			var r := (a+b)/2
			var q := Vector2(lieu.x,lieu.y)+u*r
			if (geo.rive_lac(q.x,q.y) if lac else geo.sebkha(q.x,q.y)-1.0)>0:
				b = r
			else:
				a = r
		courbe.append(u*a*100/rayon)
	var d := _chemin(courbe)+"Z"
	p.forme(d,"none",8.0)
	p.forme(d,"none",6.0,p.SAFRAN)
	p.forme(d,"#185674" if lac else "#e7d5a1",2.4)
	if not p.esquisse:
		for y in range(-90,91,9):
			for x in range(-90,91,18):
				if Geometry2D.is_point_in_polygon(Vector2(x,y),courbe) and Geometry2D.is_point_in_polygon(Vector2(x+18,y),courbe):
					p.forme("M%d %dq5 -6 9 0t9 0" % [x,y],"none",1.3,"#9cc9c1" if lac else "#8da992")


func _pays() -> void:
	# La Méditerranée. Fermer le polygone terrestre sur l'isobathe zéro.
	p.boite(-3330,-2310,6660,4620,"#144963",0)
	for j in range(-2304,860,39):
		var x := -3330 if j<-1190 else 1260
		var d := "M%d %d" % [x,j]
		for i in range(x,3400,78):
			d += "q20 -19 39 0t39 0"
		p.forme(d,"none",3.9,"#81b5ad")
		p.poser(0,10)
		p.forme(d,"none",2.0,"#d1bf83")
		p.fin()
	var rive := PackedVector2Array()
	# Rayons depuis Tunis pour conserver la courbe au cap nord-est.
	for i in range(-3330,3331,7):
		rive.append(_bord(Vector2(i,-2310)))
	for j in range(-2310,0,7):
		rive.append(_bord(Vector2(3330,j)))
	# Là où la côte repart vers l'est, un rayon la couperait deux fois.
	for z in range(0,840,3):
		var x := 3330.0+geo.rivage(3330,z)
		if x>3370:
			break
		rive.append(Vector2(x,z))
	rive.append(Vector2(3380,2360))
	rive.append(Vector2(-3380,2360))
	rive.append(Vector2(-3380,-1020))
	# À l'ouest, le rivage se poursuit jusqu'au bord du feuillet.
	var debut := PackedVector2Array()
	for j in range(-1000,-2310,-7):
		debut.append(_bord(Vector2(-3330,j)))
	debut.append_array(rive)
	var d := _chemin(debut)+"Z"
	p.forme(d,"#f7e4ba",34,"#87b8ac")
	p.forme(d,"#f7e4ba",20,p.ENCRE)
	p.forme(d,"#f7e4ba",15,p.SAFRAN)
	p.forme(d,"#f7e4ba",6,p.TERRE)
	p.nef(2160,-788,3.55)
	p.nef(-1360,-1670,2.1)
	p.nef(-1730,-1590,1.14)
	_terres()
	for nom: StringName in geo.pistes:
		var chemin := _chemin(geo.pistes[nom])
		var l: float = geo.TRACES[nom][0]*2
		p.forme(chemin,"none",l+9,p.CHAUX)
		p.forme(chemin,"none",l+3,p.LAQUE)
		p.forme(chemin,"none",l*0.45,"#e8783e")
	_aqueduc(Geo.AQUEDUC_DEBUT,Geo.AQUEDUC_FIN,1)
	_aqueduc(Vector2(249,66),Vector2(349,66),0.54)
	_tirer("pays",3328,2304,"-3328 -2304 6656 4608")


func _bord(v: Vector2) -> Vector2:
	# Bisection sur la partie convexe du littoral.
	var a := 0.0
	var b := 1.0
	for i in 16:
		var m := (a+b)*0.5
		var q := v*m
		if geo.rivage(q.x,q.y)<0:
			b = m
		else:
			a = m
	return v*a


func _terres() -> void:
	for i in 1250:
		var x := hasard.randf_range(-3220,3200)
		var z := hasard.randf_range(-1400,2250)
		if geo.rivage(x,z)<75 or geo.sebkha(x,z)<1.17 or geo.rive_lac(x,z)<45 or Geo.distance_mur(x,z)<20:
			continue
		p.poser(x,z,hasard.randf_range(0.6,1.35))
		if geo.dunes(x,z)>0.42:
			p.forme("M-58 2Q-8 -25 44 0L-10 -5Z","#f0c882",2,"#b17f4b")
		elif i%3==0:
			p.forme("M-11 0l-5 -9 14 8 4 -14 5 13 9 -5M-26 3l8 -1M15 3h7","none",2.3,"#a68b56")
		else:
			p.forme("M-8 1l9 -3 8 2","none",2,"#bb9456")
		p.fin()
	for z in range(-1220,2280,113):
		for x in range(-3300,1430,149):
			var u := x+hasard.randi_range(-46,46)
			var v := z+hasard.randi_range(-40,40)
			var h := relief.hauteur(u,v) if maxi(absi(u),absi(v))<2000 else geo.horizon(u,v)
			if h>65 and geo.djebel(u,v)<0.48 and (u>-2100 or geo.bruit(2,u,v,520)>0.21):
				var c: String = ["#88a076","#d8854d","#f0bb58","#a7af7b"][hasard.randi()%4]
				p.pic(u,v,clampf(h/102,0.87,2.46),c)
	for j in range(-12,10):
		for i in range(-12,12):
			var q := Geo.centre_parcelle(i,j)
			if geo.culture(i,j)==Geo.Culture.BLE and Geo.distance_aqueduc(q.x,q.y)>42:
				p.poser(q.x,q.y,1,geo.rang(i,j)*180.0/32)
				for k in 5:
					p.forme("M-20 %dh42" % [k*8-16],"none",4,"#e9c375")
				p.fin()


func _aqueduc(a: Vector2,b: Vector2,k: float) -> void:
	var pas := a.distance_to(b)/roundf(a.distance_to(b)/(38*k))
	p.poser(a.x,a.y,1,rad_to_deg((b-a).angle()))
	for i in roundi(a.distance_to(b)/pas):
		p.poser(i*pas,0,pas/38)
		p.forme("M0 -7H38V19H34Q19 -12 4 19H0Z","#ae633d",3)
		p.boite(0,-10,38,7,p.SAFRAN)
		p.fin()
	p.fin()


func _ville() -> void:
	var mur := Plan.REMPART
	# Repasser les abords à la plume fine. À cette échelle la largeur
	# de chaque piste redevient celle du sol, jusqu'au seuil de la porte.
	p.boite(-320,-256,640,512,"#f7e4ba",0)
	for j in range(-5,5):
		for i in range(-6,6):
			var q := Geo.centre_parcelle(i,j)
			if geo.cultivable(q.x,q.y)<0.35:
				continue
			p.poser(q.x,q.y,1,geo.rang(i,j)*180.0/32)
			if geo.culture(i,j)==Geo.Culture.BLE:
				for k in 9:
					p.forme("M-20 %dh42" % [k*4-16],"none",2.0,"#eac879")
			elif geo.plantation(i,j) in [Geo.Culture.VERGER,Geo.Culture.OLIVIERS,Geo.Culture.JARDIN]:
				for k in 6:
					p.arbre(k%3*13-13,k/3*15-4,0.22)
			p.fin()
	for m in Geo.MAISONS:
		p.maison(m.x,m.y,0.41,p.CHAUX)
	for nom: StringName in geo.pistes:
		var chemin := _chemin(geo.pistes[nom])
		var largeur: float = geo.TRACES[nom][0]*2
		p.forme(chemin,"none",largeur+1.2,"#b77344")
		p.forme(chemin,"none",largeur,"#fff2c4")
		p.forme(chemin,"none",0.9,"#bc5033")
	_aqueduc(Geo.AQUEDUC_DEBUT,Geo.AQUEDUC_FIN,10.0/38)
	_aqueduc(Vector2(249,66),Vector2(349,66),10.0/38)
	p.boite(-mur.x,-mur.y,mur.x*2,mur.y*2,"#d7a564",0)
	# Patios et terrasses en lavis, sous la couche des rues.
	for j in range(-140,140,11):
		for i in range(-161,160,12):
			var c: String = ["#eac88d","#f2d89e","#e8ba7a","#edd19b","#f4dda9"][hasard.randi()%5]
			p.poser(i+hasard.randf_range(-1,1),j,1,hasard.randf_range(-4,4))
			p.boite(-5,-5,11.8,10.8,c,0)
			p.forme("M-4 5H6V-4","none",0.48,"#ac7143")
			p.forme("M-4 4V-4H5","none",0.45,p.CHAUX)
			if hasard.randf()<0.45:
				p.boite(-1,-1,4,4,"#cd935c",0)
				p.boite(0,0,3,3,"#f8e3b2",0)
			if hasard.randf()<0.13:
				p.arbre(-1,2,0.122)
			p.fin()
	for r: Rect2 in [Plan.KASBAH,Plan.ZITOUNA,Plan.PLACE,Plan.SOUK]:
		p.boite(r.position.x,r.position.y,r.size.x,r.size.y,"#f6dfaa",0.58)
		p.boite(r.position.x+2,r.position.y+2,r.size.x-4,r.size.y-4,"#f8eac2",0.24)
	for fond in [true,false]:
		for rue in Plan.RUES:
			var l: float = rue[0]
			var c := "#9f5035" if rue[1] else "#ab7442"
			p.forme(_chemin(Plan.points(rue)),"none",l+1.24 if fond else l,c if fond else "#fff3c9")
	for x in [Plan.SOUK.position.x,Plan.SOUK.end.x-4.7]:
		for j in 16:
			p.boite(x,Plan.SOUK.position.y+4*j,4.7,4,"#c07c54" if j%2 else "#edd599",0.2)
	for a in [0,90,180,270]:
		p.poser(0,0,1,a)
		var l := mur.x if a%180==0 else mur.y
		var z := -mur.y if a%180==0 else -mur.x
		var vide := 0.0 if a==270 else 5.4
		for s: int in [-1,1]:
			var x := -l if s<0 else vide
			var longueur := l-vide
			p.boite(x,z-2.2,longueur,Plan.EPAISSEUR,"#ba6e3d",0.76)
			p.boite(x,z-1.6,longueur,2.4,"#ffd77d",0)
			for i in int(longueur/3):
				p.boite(x+3*i,z-2,1.6,1.5,p.CHAUX,0.25)
			var n := roundi(longueur/29)
			for j in range(1,n+1):
				var u := s*(vide+longueur*j/n)
				p.boite(u-3.2,z-6,6.4,6.4,p.OR,0.68)
				p.boite(u-2,z-5,4,4,p.SAFRAN,0.37)
		p.fin()
	_tirer("medina",1920,1536,"-320 -256 640 512")
