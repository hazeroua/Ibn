extends RefCounted
## Petites peintures à la gouache. Coordonnées locales de -100 à 100.
## Le même calque, sans les aplats, fournit le dessin préparatoire.

const ENCRE := "#572e20"
const LAPIS := "#103d57"
const OR := "#e59933"
const SAFRAN := "#ffdc75"
const CHAUX := "#fff1bd"
const TERRE := "#bd6336"
const LAQUE := "#ac3220"
const VERT := "#367055"
const EMAIL := "#117b79"
const OMBRE := "#783c28"
var traits := PackedStringArray()
var esquisse := false


func forme(d: String, couleur := "none", largeur := 2.2, contour := ENCRE) -> void:
	if esquisse:
		if largeur < 1.5:
			return
		couleur = "none"
		contour = ENCRE
		largeur = 2.8
	traits.append('<path d="%s" fill="%s" stroke="%s" stroke-width="%s"/>' % [
		d, couleur, contour if largeur else "none", largeur])


func poser(x: float, y: float, k := 1.0, angle := 0.0) -> void:
	traits.append('<g transform="translate(%s %s) rotate(%s) scale(%s)">' % [x,y,angle,k])


func fin() -> void:
	traits.append("</g>")


func boite(x: float, y: float, l: float, h: float, c: String, e := 2.0) -> void:
	forme("M%s %sh%sv%sh%sZ" % [x,y,l,h,-l],c,e)


func ovale(x: float,y: float,rx: float,ry: float,c: String,e := 2.0) -> void:
	forme("M%s %sa%s %s 0 1 0 %s 0a%s %s 0 1 0 %s 0" % [x-rx,y,rx,ry,2*rx,rx,ry,-2*rx],c,e)


func arc(x: float, y: float, k := 1.0, c := LAPIS) -> void:
	poser(x,y,k)
	forme("M-6 0v-10Q-8 -17 0 -21Q8 -17 6 -10V0Z",c,1.8)
	fin()


func creneaux(x: float,y: float,n: int) -> void:
	for i in n:
		forme("M%s %sv-5l3 -3 3 3v5" % [x+i*10,y],SAFRAN,1.7)


func coupole(x: float,y: float,k: float,c := EMAIL) -> void:
	poser(x,y,k)
	forme("M-29 0Q-30 -21 0 -33Q30 -21 29 0Z",c)
	for i in [-2,-1,0,1,2]:
		forme("M0 -32Q%s -22 %s 0" % [10*i,9*i],"none",1.3,SAFRAN)
	forme("M0 -33v-16")
	ovale(0,-39,3,3,OR,1.5)
	boite(-31,0,62,5,OR)
	fin()


func minaret(x: float,y: float,k: float) -> void:
	poser(x,y,k)
	boite(-11,-81,22,81,CHAUX)
	boite(5,-81,6,81,TERRE,0)
	boite(-7,-100,14,18,SAFRAN)
	forme("M0 -100v-13")
	ovale(0,-105,3.8,4,OR)
	boite(-13,-83,26,6,OR)
	boite(-11,-62,22,5,EMAIL)
	for i in 3:
		arc(i*7-7,-65,0.44)
	for i in 2:
		arc(0,-31+i*25,0.94,TERRE)
	fin()


func maison(x: float,y: float,k: float,c: String) -> void:
	poser(x,y,k)
	boite(-19,-34,38,34,c)
	boite(9,-34,10,34,TERRE,0)
	boite(-21,-37,42,4,OR)
	arc(-5,0,0.87)
	arc(10,-16,0.47)
	fin()


func fanion(x: float,y: float,k: float) -> void:
	poser(x,y,k)
	forme("M0 0v-46","none",3.6)
	forme("M1 -43Q17 -51 31 -41L45 -43L35 -34L42 -25Q11 -34 1 -21Z",LAQUE)
	forme("M4 -40Q12 -44 27 -40","none",2,SAFRAN)
	ovale(0,-47,3,3,SAFRAN)
	fin()


func arbre(x: float,y: float,k: float) -> void:
	poser(x,y,k)
	forme("M-5 0Q3 -15 -5 -31L1 -33Q8 -24 3 0Z",TERRE)
	forme("M-1 -9L-16 -23M0 -15L16 -29","none",3.6)
	for p in [Vector2(-13,-29),Vector2(12,-32),Vector2(0,-43)]:
		ovale(p.x,p.y,14,12,VERT)
		forme("M%s %sq6 -6 15 -2" % [p.x-9,p.y-4],"none",2.4,"#9ba853")
	forme("M-11 0h19")
	fin()


func palmier(x: float,y: float,k: float) -> void:
	poser(x,y,k)
	forme("M-4 0Q11 -34 0 -70Q19 -40 5 0Z",OR)
	for i in 7:
		forme("M5 %sl5 3" % [-14-i*6],"none",1.4)
	poser(2,-65)
	for a in [-82,-54,-20,17,50,82]:
		poser(0,0,1,a)
		forme("M0 0Q-7 -32 25 -38Q10 -32 10 -16L7 -17L7 -10Z",VERT)
		forme("M2 -5Q4 -23 15 -32","none",1.2,SAFRAN)
		fin()
	ovale(-5,2,4,6,TERRE)
	fin()
	fin()


func pic(x: float,y: float,k: float,c: String) -> void:
	poser(x,y,k)
	forme("M-56 1Q-41 -8 -33 -23L-24 -27L-8 -55Q-3 -69 4 -61L21 -32L28 -30L44 -8L55 -1Q12 4 -56 1Z",c)
	forme("M0 -60L7 -32L18 -17L13 -18L31 -1L52 -1L28 -29L21 -31Z",TERRE,1.3)
	forme("M-46 -4L-27 -20L-6 -54L-10 -31L-16 -29L-20 -17Z",CHAUX,0)
	forme("M-25 -5L-9 -21M23 -19L33 -7M-2 -37L2 -28","none",1.4,OMBRE)
	fin()


func tente(x: float,y: float,k: float,c: String) -> void:
	poser(x,y,k)
	forme("M-40 0Q-14 -20 0 -49Q8 -24 39 -5L35 2Z",c)
	forme("M0 -46L-23 0H19Z",CHAUX)
	forme("M0 -30L-10 0H8Z",LAPIS)
	forme("M0 -54V-46M-40 -9V6M39 -10V6")
	fin()


func nef(x: float,y: float,k: float) -> void:
	poser(x,y,k)
	forme("M-56 2Q-8 9 59 -3L44 14Q13 21 -34 15Z",TERRE,2.7)
	forme("M-42 9Q6 16 49 4","none",3,SAFRAN)
	forme("M-3 3L5 -83M38 1L33 -36","none",3)
	forme("M-46 -47L31 -80Q-9 -38 -19 -3Q-22 -35 -46 -47Z",CHAUX)
	forme("M-36 -47L21 -73","none",2.6,OR)
	forme("M8 -19L50 -38L27 0Z",CHAUX)
	forme("M5 -85L-16 -79L4 -74Z",LAQUE)
	forme("M-43 25Q-12 21 1 25T43 24","none",2.5,CHAUX)
	fin()


func peindre(n: int) -> void:
	match n:
		0: # Tunis
			maison(-59,40,1.1,SAFRAN)
			maison(52,37,1.4,CHAUX)
			coupole(11,0,1.27)
			boite(-29,4,80,40,CHAUX)
			minaret(-39,38,1.12)
			for i in 6:
				arc(i*12-19,25,0.6)
			boite(-83,33,166,25,OR)
			creneaux(-82,33,17)
			arc(0,58,1.36)
			for x in [-79,79]:
				boite(x-8,20,16,40,TERRE)
				creneaux(x-8,20,2)
				arc(x,39,0.48)
		1: # Carthage, portique rompu
			arbre(54,39,1.12)
			for i in 4:
				poser(-65+i*32,52)
				var h := 79 if i<2 else 52-i*6
				boite(-11,-h,22,h,CHAUX)
				boite(3,-h,7,h,OR,0)
				boite(-14,-h-7,28,8,SAFRAN)
				boite(-15,-6,30,8,TERRE)
				fin()
			forme("M-85 -36V-50L-4 -52L-16 -36Z",TERRE)
			forme("M-81 -50L-27 -75L-9 -52Z",SAFRAN)
			forme("M-66 -56L-30 -70L-19 -56Z",LAQUE)
		2:
			maison(-41,40,1.46,SAFRAN)
			maison(31,40,1.93,CHAUX)
			minaret(-14,38,0.86)
			arbre(64,49,1.25)
		3:
			for i in 3:
				arbre(-54+53*i,-8,1.13)
			arbre(-32,57,1.36)
			arbre(30,52,1.48)
		4: # puits et seau
			ovale(0,39,51,13,TERRE)
			boite(-51,16,102,24,OR)
			ovale(0,16,52,15,SAFRAN)
			ovale(0,16,40,10,LAPIS)
			for x in [-39,34]:
				boite(x,-52,7,67,TERRE)
			boite(-52,-53,104,8,TERRE)
			ovale(2,-48,11,11,OR)
			forme("M-3 -39V10M11 -45V-21","none",3)
			boite(2,-21,18,19,LAQUE)
		5:
			pic(-44,28,0.85,VERT)
			pic(46,27,0.83,OR)
			pic(4,44,1.39,SAFRAN)
			pic(-57,51,0.57,TERRE)
		6,8:
			if n==6:
				fanion(0,-31,1.28)
			else:
				palmier(-27,13,0.83)
			tente(-43,21,1.18,TERRE)
			tente(46,25,1.1,OR)
			tente(0,49,1.58,LAQUE if n==6 else OMBRE)
		7:
			arbre(42,38,1.03)
			coupole(-12,-12,1.04,CHAUX)
			maison(-12,46,1.5,CHAUX)
		9:
			ovale(3,43,76,15,EMAIL)
			ovale(3,40,50,6,"#60b9ad",0)
			palmier(-46,41,1.05)
			palmier(32,32,1.26)
			palmier(62,45,0.72)
		10:
			coupole(16,-4,1.42)
			boite(-34,1,107,51,CHAUX)
			minaret(-51,52,1.23)
			for i in 5:
				arc(i*20-21,52,1.15)
			boite(-36,6,111,6,OR)
		11: # vasque de la place
			ovale(0,39,74,19,OR)
			ovale(0,36,65,13,EMAIL)
			boite(-8,-16,16,53,CHAUX)
			ovale(0,-19,42,11,OR)
			ovale(0,-22,35,7,EMAIL)
			forme("M-38 28Q-21 -81 0 -26Q23 -81 40 29","none",5,EMAIL)
		12:
			for x in [-70,70]:
				boite(x-3,-36,6,88,TERRE)
			for i in 7:
				forme("M%s -51h17l%s 41q-12 13 -24 0Z" % [-59+i*17,-24+7*i],LAQUE if i%2 else SAFRAN)
			boite(-63,25,126,26,TERRE)
			for i in 8:
				ovale(-52+15*i,17,9,10,OR if i%2 else VERT)
		13:
			coupole(0,-15,1.37,EMAIL)
			for x in [-49,49]:
				coupole(x,6,0.92,SAFRAN)
			boite(-77,12,154,40,CHAUX)
			for x in [-50,0,50]:
				arc(x,52,1.5)
		14,15,16,17:
			var c: String = [TERRE,OR,CHAUX,SAFRAN][n-14]
			boite(-64,-18,128,63,c)
			creneaux(-63,-18,13)
			arc(0,45,2.58)
			for x in [-64,64]:
				boite(x-15,-44,30,90,OR)
				creneaux(x-13,-44,3)
				arc(x,-8,1.05)
			if n==14:
				fanion(-25,-26,1.07)
			else:
				boite(-40,-17,80,7,EMAIL if n==15 else LAQUE)
