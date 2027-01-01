extends "res://foule/outils/montage_charges.gd"
## Les points de prise sont dans les coordonnées locales des accessoires.
## Les conserver aussi sur les silhouettes allégées.

func amphore() -> void:
	scan("jarre",Vector3.DOWN*.31,Basis.from_scale(Vector3(1.31,1.38,1.31)),Color("c5997a"))
	# Les deux oreilles d'argile passent par la prise de la jarre d'épaule.
	for s: float in [-1,1]:
		var prise := Vector3(.167*s,-.047,0)
		var anse := tendre(Vector3(.062*s,.063,0),Vector3(.171*s,.09,0),prise,detail(10,4,2))
		anse.append_array(tendre(prise,Vector3(.168*s,-.097,0),Vector3(.116*s,-.112,0),detail(6,3,1)).slice(1))
		fil(anse,.0135,Color("ae7855"),TERRE_CUITE)
		if niveau==0:
			fil(tendre(Vector3(.077*s,.062,-.018),Vector3(.089*s,.069,0),Vector3(.077*s,.062,.018),5),
				.008,Color("a16a49"),TERRE_CUITE)

func puits() -> void:
	# La douve et l'anse du seau de la ville ne forment qu'un seul scan.
	scan("seau",Vector3(.0,-.416,.0),Basis.from_scale(Vector3(.834,.766,.834)),Color(1.19,1.13,1.03))
	var prise := tendre(Vector3(-.052,-.007,0),Vector3(0,.01,0),Vector3(.052,-.007,0),detail(7,3,2))
	fil(prise,.010,FIL,BOIS_SEC)
	if niveau==0:
		for x: float in [-.04,.04]:
			var lien := PackedVector3Array()
			for i in 25:
				var a := i*TAU/8
				lien.append(Vector3(x+.0005*i,.011*cos(a)-.003,.011*sin(a)))
			fil(lien,.0022,NOIX,LAINE,1.,4)

func provisions(nom: String) -> void:
	var un_bras := nom=="cabas"
	var h := .192 if un_bras else .137
	var r := .173 if un_bras else .168
	scan("corbeille",Vector3.DOWN*(h+.158),Basis.from_scale(Vector3(.96,1.43,.95)))
	if un_bras:
		var anse := PackedVector3Array()
		var n := detail(20,10,5)
		for j in n+1:
			var a := PI*j/n
			anse.append(Vector3(-r*cos(a),h*(sin(a)-1),.006*sin(2*a)))
		vanner(anse,.010)
	else:
		for s: float in [-1,1]:
			var depart := Vector3(s*r,0,0)
			var anse := tendre(Vector3(s*.121,-h,-.08),Vector3(s*.155,0,-.069),depart,detail(9,4,2))
			anse.append_array(tendre(depart,Vector3(s*.155,0,.069),Vector3(s*.121,-h,.08),detail(9,4,2)).slice(1))
			vanner(anse,.009)
	if nom=="panier":
		return
	# Une couche sous les fruits du dessus empêche de voir le fond.
	tour(Vector3.DOWN*h,[[.146,-.054],[.141,-.017],[0,-.008]],Color("725430"),13,detail(18,9,6))
	for i in detail(9,6,4):
		var a := 2.4*i
		var rayon := .045*sqrt(i)
		var p := Vector3(cos(a)*rayon*1.12,-h-.025+.016*cos(i*4.8)-.023*rayon/.14,sin(a)*rayon*.86)
		var fruit: String = ["citron","oignon","grenade","citron","grenade","oignon"][i%6]
		var teinte: Color = [Color("c9ca86"),Color("fff3dc"),Color("efc7a6")][i%3]
		var taille := (1.02 if fruit!="grenade" else .85)*(.98+.095*sin(i*7.))
		var axes := Basis(Vector3.UP,a)*Basis(Vector3.RIGHT,.63*sin(3.7*i))
		scan(fruit,p,axes.scaled(Vector3.ONE*taille),teinte,1 if niveau==0 else 2)

func vanner(chemin: PackedVector3Array,r: float) -> void:
	fil(chemin,r,Color("957043"),BOIS_SEC)
	if niveau!=0:
		return
	# Trois éclisses torsadées, plus larges au centre de la prise.
	for k in 3:
		var brin := PackedVector3Array()
		for j in chemin.size()-1:
			var axe := chemin[j].direction_to(chemin[j+1])
			var plat := axe.cross(Vector3.BACK).normalized()
			for i in 2:
				var a := k*TAU/3+(2*j+i)*1.13
				brin.append(chemin[j].lerp(chemin[j+1],i/2.)+r*(plat*cos(a)+Vector3.BACK*sin(a))*.83)
		fil(brin,r*.36,FIL.darkened(k*.06),LAINE,1.,4)

# Serrer la corde sur le contour des branches à la hauteur du lien.
# L'intersection est calculée une seule fois à l'atelier. Un point
# d'appui par direction suffit, même sur une branche fourchue.
func _lier(h: float,fin: int) -> Vector3:
	var coupe := PackedVector2Array()
	for i in range(0,fin,3):
		for j in 3:
			var a := points[indices[i+j]]
			var b := points[indices[i+(j+1)%3]]
			if a.y<=h and h<b.y:
				var p := a.lerp(b,(h-a.y)/(b.y-a.y))
				coupe.append(Vector2(p.x,p.z))
	var brin := PackedVector3Array()
	var n := detail(28,13,7)
	var attache := Vector3.ZERO
	for i in n:
		var dir := Vector2(.5,-.866).rotated(i*TAU/n)
		var appui := Vector2.ZERO
		for p in coupe:
			if p.dot(dir)>appui.dot(dir):
				appui = p
		var point := Vector3(appui.x,h,appui.y)
		if i==0:
			attache = point
		if i==0 or point.distance_squared_to(brin[-1])>.000049:
			brin.append(point+Vector3(dir.x,0,dir.y)*.003)
	if brin.size()>2:
		if brin[0].distance_squared_to(brin[-1])<.000049:
			brin.resize(brin.size()-1)
		brin.append(brin[0])
		fil(brin,.006,FIL,LAINE,1.,detail(6,4,3))
		if niveau==0:
			for i in brin.size():
				brin[i].y += .011+.003*cos(i*TAU/(brin.size()-1))
			fil(brin,.005,ECRU,LAINE,1.,5)
	return attache

func branches() -> void:
	for i in detail(8,6,4):
		var a := i*2.39996
		var d := .033*sqrt(i)
		var nom: String = ["branche_b","branche_c","branche_a"][i%3]
		var e := .63 if nom=="branche_a" else 1.15
		var longueur := (.92+.13*sin(i*2.19))/float([1.04,.78,1.29][i%3])
		var axe := Basis(Vector3.UP,a+.45)*Basis(Vector3.RIGHT,-PI*.5+.056*sin(8*i))
		var pied := Vector3(d*cos(a),.059*cos(4.7*i),d*sin(a))
		var taille := Vector3(.58*e,.53*e,longueur)
		var decalage := Vector3.DOWN*float(scans[nom][0].max[1])*.5*taille.y
		var teinte := Color(1.13,.97,.79).lightened(.09*(i%3))
		scan(nom,pied+axe*decalage,axe*Basis.from_scale(taille),teinte,1 if niveau==0 else 2)
	var fin := indices.size()
	var haut := _lier(.19,fin)
	var bas := _lier(-.18,fin)
	var main := Vector3(.19,.035,-.463)
	var chemin := tendre(haut,Vector3(.125,.34,-.226),main,detail(15,6,3))
	chemin.append_array(tendre(main,Vector3(.294,-.26,-.227),bas,detail(14,6,3)).slice(1))
	fil(chemin,.007,Color("9b774b"),CUIR,1.88)

func galettes() -> void:
	# Une planche ronde, deux oreilles échancrées. Le poignet se loge
	# dans l'échancrure et les doigts se referment sous le bois.
	var bois := Color("a67951")
	var n := detail(32,14,9)
	var debut := points.size()
	tour(Vector3.ZERO,[[.001,-.013],[.126,-.013],[.14,-.008],[.14,.005],[.135,.011],[0,.011]],bois,BOIS_SEC,n)
	for i in range(debut,points.size()):
		uv[i] = Vector2(points[i].x+points[i].y,points[i].z)
	for cote: float in [-1,1]:
		var attache := Vector3(cote*.113,0,-.045)
		var prise := Vector3(cote*.169,0,0)
		var bord := tendre(attache,Vector3(cote*.178,0,-.062),prise,detail(10,5,3))
		bord.append_array(tendre(prise,Vector3(cote*.164,0,.033),Vector3(cote*.114,0,.028),detail(7,4,2)).slice(1))
		fil(bord,.0105,bois,BOIS_SEC,1.,detail(9,6,4))
	for i in 3:
		var centre := Vector3(.009*cos(3*i),.036+.045*i,.009*sin(2*i))
		var r := .124-.006*i+.007*cos(i*4.)
		var forme := func(u: float,t: float) -> Vector3:
			var a := u*TAU
			var profil := sin(t*PI)
			var rayon := r*(.008+pow(profil,.55))*(1+.043*sin(3*a+i)+.021*cos(5*a))
			var x := rayon*cos(a)
			var z := rayon*sin(a)
			var y := -.025*cos(t*PI)+.0027*sin(4*a+i)*profil+.0032*sin(59*x+3*i)*cos(71*z)
			return centre+Vector3(x,y,z)
		var croute := func(c: Color,_u: float,t: float,p: Vector3) -> Color:
			var bulle := sin(95*p.x+17*i)*cos(63*p.z)+.49*sin(172*p.z)
			return c.lerp(Color("82431c"),.45*absf(2*t-1)+.46*smoothstep(.22,1.22,bulle))
		surface(detail(28,13,7),detail(12,6,3),Vector2(.6,.21),Color("d4a25f"),TERRE_CUITE,forme,true,croute)
		if niveau==0:
			for j in 3:
				var x := .043*(j-1)
				var p := centre+Vector3(x,.024,0)
				fil(tendre(p+Vector3(-.017,-.006,-.048),p+Vector3.UP*.009,p+Vector3(.017,-.005,.047),9),
					.002,Color("a15c26"),TERRE_CUITE,1.45,4)
