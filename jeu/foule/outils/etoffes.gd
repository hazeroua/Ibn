extends "res://foule/outils/denrees.gd"
## Les plis sont dans la coupe. Les côtes d'une même pièce se rejoignent
## au point d'attache, sans simulation ni nouveau calcul pendant la marche.
const INDIGO := Color("778487")
const GARANCE := Color("946055")
const CHEVRE := Color("986747")

func _pli(a: float,t: float) -> float:
	var angle := a+.06*sin(4*a+5*t)+.07*sin(3*t)
	var creux := pow(.5+.5*cos(13*angle),3.)
	return .44*cos(4*angle)+.19*sin(7*a-3*t)-.65*creux+.11*cos(22*a+t)

func ballot_noue() -> void:
	var forme := func(u: float,t: float) -> Vector3:
		var a := u*TAU
		var sous := 1.-smoothstep(.15,.55,t)
		var sommet := smoothstep(.49,1.,t)
		var drape := _pli(a,t)
		var ventre := pow(sin(t*PI),.45)*(.245-.054*sommet)
		var r := .004+ventre*(1.+drape*(.042+.135*sommet)-.041*cos(2*a))
		var y := -.134+.29*pow(t,1.56)
		y += (.022*sin(3*a+.25)-.018*cos(4*a)+drape*.027)*sin(PI*t)
		y -= .015*sous*smoothstep(.15,.22,r)
		return Vector3(r*cos(a)+.026*sommet,y,r*1.08*sin(a)+.018*sommet)
	var teinte := func(c: Color,u: float,t: float,_p: Vector3) -> Color:
		var a := TAU*u
		return c.lightened(.058*(1.+sin(3*a-2*t))).darkened(.14-.16*_pli(a,t)+.18*smoothstep(.8,1.,t))
	surface(detail(72,28,12),detail(21,10,6),Vector2(1.45,.68),INDIGO,LAINE,forme,true,teinte)
	# La cale en tissu roulé porte le fond sur la coiffe.
	var cale := func(u: float,t: float) -> Vector3:
		var a := u*TAU
		var b := t*TAU
		var r := .068+.028*cos(b)+.003*cos(6*a+b)
		return Vector3(r*cos(a),-.143+.021*sin(b)+.004*cos(3*a),r*sin(a))
	surface(detail(28,12,7),detail(8,5,3),Vector2(.44,.15),Color("867b68"),LAINE,cale)
	var noeud := Vector3(.026,.149,.018)
	# Une paire de coins par-dessus l'autre. Le bout libre retombe de
	# chaque côté du nœud, la toile se pince sous le lien.
	for k in 4:
		var a := k*PI*.5+.37
		var d := Vector3(cos(a),0,sin(a))
		var z := d.cross(Vector3.UP)
		var bout := func(u: float,t: float) -> Vector3:
			var l := (.028+.034*sin(t*PI))*(1.-.72*pow(t,4.))
			var v := 2*u-1
			var h := sin(t*PI)*(.052+.011*cos(k*8.))-.072*t
			h += l*(.12*sin(10*u+3*t)+v*.31)
			return noeud+d*((.099+.025*cos(k*4.))*t)+z*(l*v+.018*sin(4*t+k))+Vector3.UP*h
		surface(detail(9,4,2),detail(11,5,2),Vector2(.095,.20),INDIGO.lightened(.065),LAINE,bout,false)
	var boucle := tendre(noeud+Vector3(-.052,-.015,0),noeud+Vector3(0,.098,-.04),noeud+Vector3(.048,-.008,0),detail(15,6,3))
	fil(boucle,.022,INDIGO.lightened(.115),LAINE,1.2)

func rouleau() -> void:
	var volume := func(u: float,t: float) -> Vector3:
		var a := TAU*u
		var s := .095*(1.+.035*cos(4*a+3*t)+.027*sin(3*a-11*t)-.073*exp(-1350*(t-.62)*(t-.62)))
		var y := -.058*pow(absf(t-.35)*1.44,2)+.007*cos(6*t)
		var z := -.253+.745*t+.004*sin(a*3+2*t)
		return Vector3(cos(a)*s-.014*t*t,y-sin(a)*s*.89,z)
	var patine := func(c: Color,u: float,t: float,_p: Vector3) -> Color:
		return c.lightened(.038+.029*cos(u*18+13*t)).darkened(.06*smoothstep(.89,1.,t))
	surface(detail(32,16,8),detail(18,9,4),Vector2(.56,.75),GARANCE,LAINE,volume,true,patine)
	# Les spires rejoignent les deux lisières. Bord franc et doublure
	# décalée de quelques millimètres au lieu de disques concentriques.
	for cote: int in [0,1]:
		var t := float(cote)
		var milieu: Vector3 = (volume.call(0.,t)+volume.call(.5,t))*.5
		var bord := func(u: float,v: float) -> Vector3:
			var r := .004+.997*v
			var p := milieu.lerp(volume.call(u,t),r)
			p.z += (.0028*cos(8*PI*r-u*TAU)+.008*(1.-r)+.0023*sin(13*u+7*v)*v)*(2*t-1)
			return p
		surface(detail(28,12,8),detail(9,3,1),Vector2(.44,.1),GARANCE.lightened(.075),LAINE,bord)
		if niveau==0:
			var spire := PackedVector3Array()
			for i in 74:
				var p: Vector3 = bord.call(i/25.,.051+.92*i/73.+.012*sin(i*.85))
				p.z += .002*(2*t-1)
				spire.append(p)
			fil(spire,.0029,Color("aa7963"),LAINE,1.,4)
	if niveau<2:
		var bordure := func(u: float,t: float) -> Vector3:
			var p: Vector3 = volume.call(.22+.147*u+.026*sin(7*t),t)
			p.y -= .004+pow(u,5.)*(.012+.006*cos(18*t))
			return p
		surface(detail(6,2,2),detail(33,12,6),Vector2(.085,.75),GARANCE.lightened(.095),LAINE,bordure,false)
		if niveau==0:
			var lisiere := PackedVector3Array()
			for k in 34:
				lisiere.append(bordure.call(1.,k/33.))
			fil(lisiere,.0027,GARANCE.lightened(.20),LAINE,1.35,4)
		var chemin := PackedVector3Array()
		var n := detail(28,12,6)
		for j in n+1:
			var u := j/float(n)
			chemin.append(volume.call(u,.62)+Vector3(cos(u*TAU),-sin(u*TAU),0)*.006)
		fil(chemin,.0045,FIL,LAINE,1.3,5)

func sac() -> void:
	var forme := func(u: float,t: float) -> Vector3:
		var a := u*TAU
		var r := .184*pow(sin(PI*minf(1.,t*1.06)),.42)
		r *= 1.-.84*smoothstep(.49,.85,t)
		r += .004+.031*smoothstep(.864,.99,t)
		r *= 1.+(.078+.23*t*t)*_pli(a,t)
		var y := -.45+.513*t+.013*sin(5*a+2*t)*t
		return Vector3(cos(a)*r+.029*sin(PI*t),y,sin(a)*r*.83+.064*pow(1.-t,2))
	var froisse := func(c: Color,u: float,t: float,_p: Vector3) -> Color:
		return c.darkened(clampf(.09-.15*_pli(TAU*u,t)+.16*pow(1.-t,4.),0,.46))
	surface(detail(40,18,9),detail(18,9,5),Vector2(.99,.52),Color("b19c77"),LAINE,forme,true,froisse)
	cercle(Vector3(.011,-.013,.002),Vector3(.036,.004,.031),.005,NOIX)
	if niveau==0:
		for s: float in [-1,1]:
			var trace := PackedVector3Array()
			for i in 25:
				var p: Vector3 = forme.call(.25+.25*s,i/29.)
				trace.append(p+Vector3.LEFT*.003*s)
			fil(trace,.003,ECRU)

func paquet() -> void:
	var corps := func(u: float,t: float) -> Vector3:
		var a := TAU*u
		var r := .02+.98*pow(sin(PI*t),.55)
		r *= 1.+.105*_pli(a,t)
		return Vector3(r*.123*cos(a),-.125+.118*t+.005*cos(3*a+t)*r,r*.087*sin(a))
	surface(detail(32,14,8),detail(12,6,4),Vector2(.72,.23),Color("b69f7c"),LAINE,corps)
	for signe: float in [-1,1]:
		var repli := func(u: float,t: float) -> Vector3:
			var a := (u-.5)*PI
			var b := signe*(.092-.091*t)
			return Vector3(b*cos(a),-.059+.051*sin(t*PI*.5)+.01*cos(a*3+t),.08*sin(a)*(1.-.73*t))
		surface(detail(15,6,3),detail(8,3,2),Vector2(.28,.11),ECRU,LAINE,repli,false)
	# Une seule ficelle qui serre la toile, les bouts entre les doigts.
	var corde := PackedVector3Array()
	var n := detail(32,14,7)
	for i in n+1:
		var a := TAU*i/n
		corde.append(Vector3(.023*sin(a),-.065+.063*cos(a),.089*sin(a)))
	fil(corde,.0038,NOIX)
	for s: float in [-1,1]:
		fil(tendre(Vector3.ZERO,Vector3(.026*s,.019,.018*s),Vector3(.061*s,-.029,.034*s),detail(10,4,2)),.0035,FIL)
	cercle(Vector3.ZERO,Vector3(.014,.005,.009),.004,FIL)

func gourde() -> void:
	# La peau gonfle sous le poids de l'eau. Aux deux extrémités, la
	# couture rentre entre les lobes. Le col reste à l'origine de la prise.
	var peau := func(u: float,t: float) -> Vector3:
		var a := TAU*u
		var r := .008+.135*pow(sin(PI*minf(1.,t*1.12)),.48)*(1.-smoothstep(.36,.88,t))
		r += .018*smoothstep(.65,.9,t)
		r *= 1.+.025*sin(5*a+4*t)+.09*t*_pli(a,t)
		var y := -.42+.46*t+.036*pow(cos(a),2)*sin(t*TAU)
		return Vector3(r*cos(a)+.023*sin(PI*t),y,r*.61*sin(a))
	var use := func(c: Color,u: float,t: float,_p: Vector3) -> Color:
		var plis := .14*pow(absf(cos(6*u*TAU+t)),8)*t
		return c.darkened(plis+.17*(1.-t)).lightened(.061*smoothstep(.43,.88,t))
	surface(detail(34,16,8),detail(22,10,6),Vector2(.69,.52),CHEVRE,CUIR,peau,true,use)
	for u: float in [0,.5]:
		var bord := PackedVector3Array()
		var n := detail(30,10,5)
		var sens := cos(TAU*u)
		for i in n+1:
			var t := .02+.85*i/n
			var p: Vector3 = peau.call(u,t)
			bord.append(p)
			if niveau==0 and i%2==1:
				fil([p+Vector3(0,-.002,-.008),p+Vector3(.005*sens,.001,0),p+Vector3(0,.004,.007)],.00135,FIL,LAINE,1.,4)
		fil(bord,.004,NOIX,CUIR)
		var haut: Vector3 = peau.call(u,.72)
		var bas: Vector3 = peau.call(u,.39)
		fil(tendre(haut,Vector3(.21*sens,-.148,.021),bas,detail(14,7,3)),.004,CHEVRE,CUIR,2.)
	tour(Vector3.ZERO,[[.018,.034],[.022,.066],[0,.068]],Color("8a633e"),BOIS_SEC,detail(14,9,5))
	cercle(Vector3.UP*.026,Vector3(.027,.001,.019),.0035,FIL)
