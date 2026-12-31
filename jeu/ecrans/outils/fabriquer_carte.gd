extends SceneTree
## node jeu/ecrans/outils/toitures.mjs
## node outils/godot.mjs script res://ecrans/outils/fabriquer_carte.gd
## Les originaux restent hors import. Deux textures compressées en jeu.
const Geo := preload("res://terre/outils/geo.gd")
const Plan := preload("res://ville/outils/plan_tunis.gd")
const Peintre := preload("res://ecrans/outils/miniatures.gd")
const SOURCE := "res://ecrans/outils/.planches/"
const LARGEUR := 2240
const HAUT := 1552
const BAS := 1792
const CASE := 192
var p := Peintre.new()
var geo := Geo.new()
var hasard := RandomNumberGenerator.new()


func _initialize() -> void:
	hasard.seed = 1347
	if "--route" in OS.get_cmdline_user_args() or "--route" in OS.get_cmdline_args():
		var papier := Image.load_from_file("res://ecrans/pays.png")
		_route(papier)
		var erreur := papier.save_png("res://ecrans/pays.png")
		print("Retouche ",error_string(erreur))
		quit(int(erreur != OK))
		return
	var toits: Array = JSON.parse_string(FileAccess.get_file_as_string(SOURCE+"toits.json"))
	if toits.is_empty():
		push_error("Lancer d’abord toitures.mjs")
		quit(1)
		return
	_atlas()
	var carte := Image.create_empty(LARGEUR,HAUT+BAS,false,Image.FORMAT_RGB8)
	var pays := _lire("terre")
	# Calage du cap à l'est de Carthage, de la plage nord et du golfe.
	var cap := pays.duplicate() as Image
	var w := pays.get_width()
	var h := pays.get_height()
	for y in h:
		var t := float(y)/h
		var dx := 0.045*smoothstep(0.23,0.44,t)*(1-smoothstep(0.52,0.68,t))
		var dy := 0.033*smoothstep(0,0.2,t)*(1-smoothstep(0.22,0.39,t))
		for x in w:
			var u := float(x)/w
			var a := dx*smoothstep(0.38,0.68,u)*(1-smoothstep(0.72,1,u))
			cap.set_pixel(x,y,pays.get_pixel(roundi(x-a*w),roundi(y-dy*h)))
	_pistes(false)
	_tirer(carte,cap,0,HAUT,"-3328 -2304 6656 4608")
	_ville(carte,toits)
	_route(carte)
	print("Territoires ",carte.get_size()," ",error_string(carte.save_png("res://ecrans/pays.png")))
	quit()


func _lire(nom: String) -> Image:
	var image := Image.load_from_file(SOURCE+nom+".png")
	image.convert(Image.FORMAT_RGBA8)
	return image


func _tirer(carte: Image,fond: Image,y: int,h: int,cadre: String) -> void:
	var svg := '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="%s" preserveAspectRatio="none">' % [LARGEUR,h,cadre]
	svg += '<g stroke-linecap="round" stroke-linejoin="round">'+"".join(p.traits)+"</g></svg>"
	p.traits.clear()
	var image := Image.new()
	if image.load_svg_from_string(svg) != OK:
		push_error(cadre)
		return
	fond.resize(LARGEUR,h,Image.INTERPOLATE_LANCZOS)
	# Le papier affleure aussi sous les lavis des toits et des routes.
	for j in h:
		for i in LARGEUR:
			var c := image.get_pixel(i,j)
			if c.a>0:
				c.a *= hasard.randf_range(0.78,1.0)
				image.set_pixel(i,j,c)
	fond.blend_rect(image,Rect2i(0,0,LARGEUR,h),Vector2i.ZERO)
	fond.convert(Image.FORMAT_RGB8)
	carte.blit_rect(fond,Rect2i(0,0,LARGEUR,h),Vector2i(0,y))


func _atlas() -> void:
	var original := _lire("lieux")
	var atlas := Image.create_empty(CASE*5,CASE*8,false,Image.FORMAT_RGBA8)
	var lignes := [0,301,564,866,original.get_height()]
	for i in 20:
		var col := i%5
		var rang := i/5
		var x := [0,282,559,836,1120,original.get_width()]
		if rang==0:
			x = [0,286,564,838,1129,original.get_width()]
		var img := original.get_region(Rect2i(x[col],lignes[rang],x[col+1]-x[col],lignes[rang+1]-lignes[rang]))
		# Détourage sur le blanc froid, en conservant la chaux des façades.
		for j in img.get_height():
			for u in img.get_width():
				var c := img.get_pixel(u,j)
				c.a = 1-smoothstep(0.845,0.965,minf(c.r,minf(c.g,c.b)))
				img.set_pixel(u,j,c)
		img = img.get_region(img.get_used_rect())
		var k := (CASE-12.0)/maxi(img.get_width(),img.get_height())
		if i==5:
			# Dégager les contreforts du Djebel et laisser mourir le lavis au pied.
			for j in img.get_height():
				for u in img.get_width():
					var bord := minf(u,img.get_width()-1-u)
					var v := float(j)/img.get_height()
					var relief := (1-v)*0.32*img.get_width()+5*sin(j*0.21)+3*cos(j*0.58)
					var c := img.get_pixel(u,j)
					c.a *= smoothstep(relief-4,relief+2,bord)
					c.a *= smoothstep(0,0.11,1-v+0.02*sin(u*0.17))
					img.set_pixel(u,j,c)
		img.fix_alpha_edges()
		img.resize(roundi(img.get_width()*k),roundi(img.get_height()*k),Image.INTERPOLATE_LANCZOS)
		var coin := Vector2i(col,rang)*CASE+(Vector2i.ONE*CASE-img.get_size())/2
		atlas.blit_rect(img,Rect2i(Vector2i.ZERO,img.get_size()),coin)
		# Un trait à la frontière des aplats, rien au centre des surfaces.
		var encre := Color("552e1e")
		for j in range(1,img.get_height()-1):
			for u in range(1,img.get_width()-1):
				var c := img.get_pixel(u,j)
				var bord := 0.0
				var sombre := 1.0
				for d in [Vector2i.LEFT,Vector2i.RIGHT,Vector2i.UP,Vector2i.DOWN]:
					var voisin := img.get_pixel(u+d.x,j+d.y)
					bord = maxf(bord,absf(c.a-voisin.a))
					sombre = minf(sombre,voisin.get_luminance())
				encre.a = minf(1.0,1.65*maxf(bord,smoothstep(0.09,0.48,c.get_luminance()-sombre)*c.a))
				atlas.set_pixelv(coin+Vector2i(u,j+CASE*4),encre)
	print("Vignettes ",atlas.get_size()," ",error_string(atlas.save_png("res://ecrans/miniatures.png")))


func _chemin(ligne: PackedVector2Array) -> String:
	var s := "M"
	for v in ligne:
		s += "%.2f %.2f " % [v.x,v.y]
	return s


func _pistes(ville: bool) -> void:
	for nom: StringName in geo.pistes:
		if not ville and nom==&"ronde":
			continue
		var chemin := _chemin(geo.pistes[nom])
		var largeur: float = geo.TRACES[nom][0]*2
		_encrer(chemin,largeur,ville)
	_aqueduc(Geo.AQUEDUC_DEBUT,Geo.AQUEDUC_FIN,0.27 if ville else 1.0)
	_aqueduc(Vector2(249,66),Vector2(349,66),0.27 if ville else 0.54)


func _encrer(chemin: String, largeur: float, ville: bool) -> void:
	if ville:
		p.forme(chemin,"none",largeur+1.15,"#a6693b")
		p.forme(chemin,"none",largeur,"#fff1c1")
		p.forme(chemin,"none",0.82,"#b7512f")
	else:
		p.forme(chemin,"none",largeur+11,"#ffeecc")
		p.forme(chemin,"none",largeur+5,"#952b18")
		p.forme(chemin,"none",2.4,"#f9b555")


## --route sur la planche de départ. Seul le trait antialiasé modifie le papier.
func _route(carte: Image) -> void:
	var route := preload("res://terre/outils/piste.gd").new()
	hasard.seed = 1764
	for i in 2:
		var h := BAS if i else HAUT
		var y := HAUT if i else 0
		var fond := carte.get_region(Rect2i(0,y,LARGEUR,h))
		var avant := fond.duplicate() as Image
		fond.convert(Image.FORMAT_RGBA8)
		_encrer(_chemin(route.points),6.0,i==1)
		_tirer(carte,fond,y,h,route.lieu.cadres[i])
		var modifie := 0
		for j in h:
			for x in LARGEUR:
				if avant.get_pixel(x,j) != carte.get_pixel(x,j+y):
					modifie += 1
		print("Pixels retouchés ",modifie," / ",h*LARGEUR)
	var icone := Image.create_empty(2*CASE,CASE,false,Image.FORMAT_RGBA8)
	for i in 2:
		p.esquisse = i==1
		p.ovale(0,39,85,19,p.SAFRAN)
		p.minaret(-22,24,0.93)
		p.coupole(6,1,0.77,p.CHAUX)
		p.maison(-42,29,1.22,p.CHAUX)
		p.maison(7,29,0.87,p.OR)
		p.maison(39,38,1.14,p.CHAUX)
		p.arbre(65,40,0.77)
		p.arbre(-61,42,0.84)
		p.maison(-12,39,0.9,p.SAFRAN)
		for k in 3:
			p.poser(-20+k*18,53-abs(k-1)*5,1,k*18-12)
			p.ovale(0,0,11,8,p.CHAUX)
			p.ovale(0,0,3,2,p.OMBRE)
			p.fin()
		var img := Image.new()
		var svg := '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="-96 -108 192 192"><g stroke-linejoin="round">'+"".join(p.traits)+"</g></svg>"
		p.traits.clear()
		if img.load_svg_from_string(svg) != OK:
			push_error("Dessin des Trois Meules")
			return
		icone.blit_rect(img,Rect2i(0,0,CASE,CASE),Vector2i(i*CASE,0))
	icone.fix_alpha_edges()
	print("Vignette ",error_string(icone.save_png("res://ecrans/meules.png")))


func _aqueduc(a: Vector2,b: Vector2,k: float) -> void:
	var pas := a.distance_to(b)/roundf(a.distance_to(b)/(38*k))
	p.poser(a.x,a.y,1,rad_to_deg((b-a).angle()))
	for i in roundi(a.distance_to(b)/pas):
		p.poser(i*pas,0,pas/38)
		p.forme("M0 -7H38V19H34Q19 -12 4 19H0Z","#ae633d",3)
		p.boite(0,-10,38,7,p.SAFRAN)
		p.fin()
	p.fin()


func _toit(t: Array) -> void:
	var l := float(t[2])*0.5
	var h := float(t[3])*0.5
	if minf(l,h)<0.95:
		return
	var ton: String = ["#fcf1da","#fbe9bf","#f5d399","#eeb583","#f7dfb3","#f3dfc5",
		"#dc865b","#fff2d6","#f5c279","#edf2dc","#f7cfad"][hasard.randi()%11]
	p.poser(t[0],t[1],1,rad_to_deg(t[4]))
	var v := Vector2(0.38,0.81).rotated(-t[4])*minf(1.7,t[5]*0.21)
	p.boite(-l+v.x,-h+v.y,l*2,h*2,"#9f512f",0.27)
	var d := "M%.2f %.2fL%.2f %.2fL%.2f %.2fL%.2f %.2fZ" % [-l,-h,l+hasard.randf_range(-0.3,0.3),-h,l,h,-l,h+hasard.randf_range(-0.26,0.26)]
	p.forme(d,ton,0.4,"#864425")
	p.boite(-l+0.45,-h+0.45,l*2-0.9,h*2-0.9,"none",0.26)
	var r := mini(int(l),int(h))
	if r>=3 and hasard.randf()<0.45:
		var a := r*0.49
		p.boite(-a,-a,a*2,a*2,"#8a412a",0.27)
		p.boite(-a+0.72,-a+0.58,a*2-0.72,a*2-0.58,"#f2b768",0)
		if hasard.randf()<0.46:
			p.arbre(0.18,1.3,0.062)
	elif r>=2 and hasard.randf()<0.23:
		p.ovale(0.35,0.52,r*0.69,r*0.7,"#984631",0)
		p.ovale(0,0,r*0.68,r*0.68,"#fff4cf" if hasard.randf()<0.64 else "#198480",0.29)
		p.ovale(-0.34,-0.43,r*0.31,r*0.25,"#fff6dd",0)
	elif r>=2:
		p.boite(-l+0.6,h-1.88,1.44,1.31,"#bb7844",0.2)
		if hasard.randf()<0.32:
			p.boite(-l+0.72,-h+0.7,l*0.8,1.3,"#b3472b",0.18)
	p.fin()


func _ville(carte: Image,toits: Array) -> void:
	_pistes(true)
	var mur := Plan.REMPART
	p.boite(-mur.x,-mur.y,mur.x*2,mur.y*2,"#bd7845",0)
	for t: Array in toits:
		_toit(t)
	# L'enluminure a été peinte d'après le tirage des emprises ci-dessus.
	# La recaler sur les angles du chemin de ronde, puis repasser le plan
	# par-dessus pour garder chaque ruelle ouverte à sa largeur réelle.
	const CADRE := "-300 -240 600 480"
	_tirer(carte,_lire("jardins"),HAUT,BAS,CADRE)
	var ville := carte.get_region(Rect2i(0,HAUT,LARGEUR,BAS))
	ville.convert(Image.FORMAT_RGBA8)
	var lavis := _lire("lavis").get_region(Rect2i(232,876,561,491))
	lavis.resize(1220,1070,Image.INTERPOLATE_LANCZOS)
	for j in lavis.get_height():
		for i in lavis.get_width():
			var c := lavis.get_pixel(i,j)
			c.a = 0.94
			lavis.set_pixel(i,j,c)
	ville.blend_rect(lavis,Rect2i(Vector2i.ZERO,lavis.get_size()),Vector2i(510,361))
	for r: Rect2 in [Plan.KASBAH,Plan.ZITOUNA,Plan.PLACE,Plan.SOUK]:
		p.boite(r.position.x,r.position.y,r.size.x,r.size.y,"#e5b274",0.66)
		p.boite(r.position.x+1,r.position.y+1,r.size.x-2,r.size.y-2,"#fff0c8",0.32)
	for fond in [true,false]:
		for rue in Plan.RUES:
			var l: float = rue[0]
			var c := "#89452b" if rue[1] else "#a36338"
			p.forme(_chemin(Plan.points(rue)),"none",l+1.03 if fond else l,c if fond else "#fff4d1")
	# Toiture continue du marché et ses lanterneaux.
	var s := Plan.SOUK
	p.poser(s.get_center().x,s.position.y)
	p.boite(-7,0,14,s.size.y,"#a66730",0.48)
	for i in 8:
		p.poser(0,i*8)
		p.forme("M-6.6 8V0L0 -1V7Z","#47938a",0.26)
		p.forme("M0 7V-1L6.6 0V8Z","#165452",0.26)
		for j in 3:
			p.poser(0,1+j*2)
			p.forme("M-6 1L0 0L6 1","none",0.27,p.SAFRAN)
			p.fin()
		p.ovale(0,3.8,2.4,2.8,p.OR,0.43)
		p.ovale(0,3.5,1.65,2.1,p.SAFRAN,0.27)
		p.ovale(-0.4,3.1,0.65,0.91,p.CHAUX,0)
		p.fin()
	p.fin()
	for a in [0,90,180,270]:
		p.poser(0,0,1,a)
		var l := mur.x if a%180==0 else mur.y
		var z := -mur.y if a%180==0 else -mur.x
		var vide := 0.0 if a==270 else 5.4
		for cote: int in [-1,1]:
			var x := -l if cote<0 else vide
			var longueur := l-vide
			p.boite(x,z-2.2,longueur,Plan.EPAISSEUR,"#ba6e3d",0.76)
			p.boite(x,z-1.6,longueur,2.4,"#ffd77d",0)
			for i in int(longueur/3):
				p.boite(x+3*i,z-2.8,1.6,2,p.CHAUX,0.32)
			var n := roundi(longueur/29)
			for j in range(1,n+1):
				var u := cote*(vide+longueur*j/n)
				p.boite(u-3.8,z-5,7.6,8.4,p.OR,0.68)
				p.boite(u-3,z-5,6,6,p.SAFRAN,0.37)
				p.boite(u-1.6,z-3.6,3.2,3.2,p.TERRE,0.31)
		p.fin()
	_tirer(carte,ville,HAUT,BAS,CADRE)
