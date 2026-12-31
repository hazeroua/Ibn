extends "res://corps/outils/epreuve.gd"
## Projection orthographique des quartiers importés et des dernières poses
## après modification. Le décor et le tampon de profondeur sont fixes par plan.
var sol := 0.0
var fond: Image
var relief := PackedFloat32Array()
var centre: Vector3
var angle: Basis
var pas_pixel := 0.0
var arbres: Array[Node]
var grille := "--reperes" in OS.get_cmdline_user_args()

func installer(ville: Node, camera: Camera3D, cible: Vector3) -> void:
	largeur = 960
	hauteur = 540
	centre = cible
	sol = Monde.hauteur(centre.x,centre.z)
	taille = camera.size
	angle = camera.global_basis
	objectif = Transform3D(angle,centre).affine_inverse()
	pas_pixel = hauteur/taille
	palette = Jour.new()
	palette.calculer(Heure.heure)
	jour = (angle.inverse()*Heure.direction_soleil()).normalized()
	lampe = Basis.looking_at(-jour).transposed()
	occultation.resize(COTE*COTE)
	profondeur.resize(largeur*hauteur)
	profondeur.fill(-INF)
	image = Image.create_empty(largeur,hauteur,false,Image.FORMAT_RGB8)
	image.fill(Color("a9c5d2"))
	# Le pavage de la médina est produit par le nuanceur de sol.
	# Ici, projeter le plan à son altitude et les volumes au-dessus.
	var axe := angle.z
	for y in hauteur:
		for x in largeur:
			var p := centre+(angle.x*(x-largeur/2)+angle.y*(hauteur/2-y))/pas_pixel
			var z := (sol-p.y)/axe.y
			if z>2.65 or z < -54:
				continue
			var q := p+axe*z
			var u := q.x*1.58+0.5*(floori(q.z*2.7)&1)
			var v := q.z*2.7
			var bruit := float(hash(Vector2i(x,y))%97)/97
			var nuance := float(hash(Vector2i(floori(u),floori(v)))%83)/83
			var teinte := Color("ceb597")*(0.91+0.11*nuance+0.055*bruit)
			if absf(roundf(u)-u)<0.008 or absf(roundf(v)-v)<0.014:
				teinte *= 0.83
			if grille and (absf(roundf(q.x*100)-q.x*100)<0.075 or absf(roundf(q.z*100)-q.z*100)<0.075):
				teinte *= 0.86
			image.set_pixel(x,y,teinte)
			profondeur[x+y*largeur] = z
	if arbres.is_empty():
		arbres = ville.find_children("*","MeshInstance3D",true,false)
	var cadre := AABB(Vector3(-2.6,-1.8,-16),Vector3(5.2,3.6,18.3))
	for n: MeshInstance3D in arbres:
		if not n.is_visible_in_tree() or not n.mesh is ArrayMesh or n.visibility_range_begin>0 or n.cast_shadow==GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY:
			continue
		var t := objectif*n.global_transform
		if not (t*n.mesh.get_aabb()).intersects(cadre):
			continue
		var m := n.mesh as ArrayMesh
		for i in m.get_surface_count():
			if m.surface_get_array_len(i)>180000:
				continue
			_decor(m.surface_get_arrays(i),t)
	fond = image
	relief = profondeur

func _decor(a: Array, t: Transform3D) -> void:
	if a[Mesh.ARRAY_COLOR]==null or a[Mesh.ARRAY_INDEX]==null:
		return
	var sommets: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	var couleurs: PackedColorArray = a[Mesh.ARRAY_COLOR]
	var triangles: PackedInt32Array = a[Mesh.ARRAY_INDEX]
	var vue := t*sommets
	var k := Vector3(pas_pixel,-pas_pixel,1)
	var milieu := Vector3(largeur/2,hauteur/2,0)
	for i in range(0,triangles.size(),3):
		var ia := triangles[i]
		var p := vue[ia]
		if p.z>2.1 or p.z < -16 or absf(p.x)>10 or absf(p.y)>8:
			continue
		var b := vue[triangles[i+1]]
		var c := vue[triangles[i+2]]
		var normal := (c-p).cross(b-p).normalized()
		if normal.z<0:
			normal = -normal
		p = p*k+milieu
		b = b*k+milieu
		c = c*k+milieu
		var x0 := maxi(0,ceili(minf(p.x,minf(b.x,c.x))))
		var x1 := mini(largeur-1,floori(maxf(p.x,maxf(b.x,c.x))))
		if x0>x1:
			continue
		var y0 := maxi(0,ceili(minf(p.y,minf(b.y,c.y))))
		var y1 := mini(hauteur-1,floori(maxf(p.y,maxf(b.y,c.y))))
		if y0>y1:
			continue
		var u := b-p
		var v := c-p
		var det := u.x*v.y-u.y*v.x
		if absf(det)<0.0001:
			continue
		var teinte := couleurs[ia]
		teinte = (teinte*teinte*(0.96+1.52*maxf(0,normal.dot(jour))+0.32*normal.y)).linear_to_srgb()
		teinte = teinte.lerp(Color("dec3a0"),0.09+0.017*maxf(0,-p.z))
		for y in range(y0,y1+1):
			for x in range(x0,x1+1):
				var s := ((x-p.x)*v.y-(y-p.y)*v.x)/det
				var r := ((y-p.y)*u.x-(x-p.x)*u.y)/det
				if s<0 or r<0 or r+s>1:
					continue
				var z := p.z+s*u.z+r*v.z
				var j := y*largeur+x
				var monde := centre+angle*Vector3((x-largeur/2)/pas_pixel,(hauteur/2-y)/pas_pixel,z)
				if taille>3.2 and absf(monde.z-centre.z)>0.84 and z>0:
					continue
				if monde.y<sol+.06 and absf(normal.dot(angle.inverse()*Vector3.UP))>0.95:
					continue
				if z>profondeur[j] and z<2.1:
					profondeur[j] = z
					image.set_pixel(x,y,teinte*(0.952+0.072*float(hash(Vector2i(x,y))%89)/89))

func commencer() -> void:
	image = fond.duplicate()
	profondeur = relief.duplicate()
	occultation.fill(-10)

func dessiner(c: CorpsAnime, pose: Array) -> void:
	if pose.is_empty():
		_lier(c.squelette,c._drape.maille.skin,pose)
	liens = pose[0]
	tete = pose[1]
	phase = c.phase
	clin = c._drape.clignement
	var s := c.squelette
	for nom: String in ["piedG","piedD"]:
		var id := s.find_bone(nom)
		var p := liens[id]*s.get_bone_global_rest(id).origin
		_contact(Vector2(p.x,-p.y+0.084*c.echelle))
	_preparer(_maille(c),c._drape.mimique)
	_draper(c)
	_facettes(c.pose==&"assis")
	_tracer(true)
	_ombre_sol(c)
	_contact_ourlet(c)
	_tracer(false)
	if grille:
		for nom: String in ["piedG","piedD","tibiaG","tibiaD","bassin","mainD","brasD","tete"]:
			var id := s.find_bone(nom)
			var q := liens[id]*s.get_bone_global_rest(id).origin
			var pixel := Vector2i(Vector2(largeur/2,hauteur/2)+Vector2(q.x,-q.y)*pas_pixel)
			image.fill_rect(Rect2i(pixel-Vector2i(2,2),Vector2i(5,5)),Color("25353c"))
			image.fill_rect(Rect2i(pixel-Vector2i.ONE,Vector2i(3,3)),Color("fbcc72"))

# Le rendu sans carte n'a pas les dérivées du fragment. Reconstruire
# la pente des plis à partir des faces après passage du patron.
func _facettes(croise: bool) -> void:
	var pentes := PackedVector3Array()
	pentes.resize(points.size())
	for j in range(0,indices.size(),3):
		var a := indices[j]
		if roundi(matieres[a].y) not in [1,4,5,8,10]:
			continue
		var b := indices[j+1]
		var c := indices[j+2]
		var pente := (points[c]-points[a]).cross(points[b]-points[a]).normalized()
		pentes[a] += pente
		pentes[b] += pente
		pentes[c] += pente
	for i in points.size():
		if pentes[i].is_zero_approx():
			continue
		var n := pentes[i].normalized()
		if croise and roundi(matieres[i].y)==1:
			var forme := normales[i]
			if n.dot(forme)<0:
				n = -n
			normales[i] = forme.lerp(n,.24).normalized()
			continue
		if n.z<0:
			n = -n
		var lisse := normales[i]
		if n.dot(lisse)<0:
			lisse = -lisse
		normales[i] = lisse.lerp(n,.38).normalized()

# Ombre diffuse courte à la jonction des bords et du sol. Le tampon
# de profondeur évite de peindre sur le voisin ou le banc.
func _contact_ourlet(c: CorpsAnime) -> void:
	if not c._drape.sol:
		return
	var rayon := maxi(2,roundi(pas_pixel*.094))
	var rr := float(rayon*rayon)
	var masque := PackedFloat32Array()
	masque.resize(largeur*hauteur)
	var haut := angle.inverse()*Vector3.UP
	var origine := objectif*c.global_position
	var traces := {}
	for j in range(0,indices.size(),3):
		if roundi(matieres[indices[j]].y) not in [1,5,8,9]:
			continue
		for e in 3:
			var ia := indices[j+e]
			var ib := indices[j+(e+1)%3]
			var pa := points[ia]
			var pb := points[ib]
			var a := haut.dot(pa-origine)
			var b := haut.dot(pb-origine)
			if maxf(a,b)>.056 or minf(a,b)<-.005:
				continue
			var cle := Vector2i(mini(ia,ib),maxi(ia,ib))
			if traces.has(cle):
				continue
			traces[cle] = true
			pa -= haut*a
			pb -= haut*b
			var u := Vector2(pa.x,-pa.y)*pas_pixel+Vector2(largeur,hauteur)*.5
			var v := Vector2(pb.x,-pb.y)*pas_pixel+Vector2(largeur,hauteur)*.5
			var force := .32*(1.0-smoothstep(.002,.065,.5*(a+b)))
			var sx := maxi(0,floori(minf(u.x,v.x))-rayon)
			var ex := mini(largeur,ceili(maxf(u.x,v.x))+rayon)
			var sy := maxi(0,floori(minf(u.y,v.y))-rayon/2)
			var ey := mini(hauteur,ceili(maxf(u.y,v.y))+rayon/2)
			u.y *= 2.8
			v.y *= 2.8
			for y in range(sy,ey):
				for x in range(sx,ex):
					var k := x+y*largeur
					if masque[k]>=force:
						continue
					var z := Vector2(x,y*2.8)
					var d := z.distance_squared_to(Geometry2D.get_closest_point_to_segment(z,u,v))
					var m := maxf(0,1.0-d/rr)
					masque[k] = maxf(masque[k],force*m*m)
	for k in masque.size():
		if masque[k]>.001 and profondeur[k]==relief[k]:
			image.set_pixel(k%largeur,k/largeur,image.get_pixel(k%largeur,k/largeur).darkened(masque[k]))

func _ombre_sol(c: CorpsAnime) -> void:
	var origine := objectif*c.global_position
	var taille_pixel := COTE/(taille*1.6)
	var rayon := int(pas_pixel*2.15)
	var x0 := roundi(largeur/2+origine.x*pas_pixel)
	var y0 := roundi(hauteur/2-origine.y*pas_pixel)
	for y in range(maxi(0,y0-rayon/2),mini(hauteur,y0+rayon/2)):
		for x in range(maxi(0,x0-rayon),mini(largeur,x0+rayon)):
			var k := y*largeur+x
			var z := profondeur[k]
			if z==-INF or z!=relief[k]:
				continue
			var p := Vector3((x-largeur/2)/pas_pixel,(hauteur/2-y)/pas_pixel,z)
			var l := lampe*p
			var a := roundi(COTE*0.5+l.x*taille_pixel)
			var b := roundi(COTE*0.5-l.y*taille_pixel)
			if a<1 or a>=COTE-1 or b<1 or b>=COTE-1:
				continue
			var indice := a+b*COTE
			var masque := int(occultation[indice]>l.z)+int(occultation[indice+1]>l.z)+int(occultation[indice+COTE]>l.z)
			if masque:
				image.set_pixel(x,y,fond.get_pixel(x,y)*Color(0.878,0.89,0.916).lerp(Color(0.62,0.67,0.72),masque/3.0))

## Même enveloppe entre les appuis que dans three_corps, vue du serveur sans rendu.
const Plis := preload("res://corps/outils/patron_plie.gd")
func _maille(c: CorpsAnime) -> ArrayMesh:
	if c.pose==&"assis":
		var origine := c._source_proche
		return preload("res://corps/tailleur.gd").preparer(origine.get_meta(&"assis",origine))
	return c._source_proche

func _draper(c: CorpsAnime) -> void:
	var s := c.squelette
	var t := objectif*s.global_transform
	var repere := t.affine_inverse()
	var a := _maille(c).surface_get_arrays(0)
	var repos: PackedFloat32Array = a[Mesh.ARRAY_CUSTOM0]
	var d := c._drape
	var bassin := repere*(liens[d._bassin]*s.get_bone_global_rest(d._bassin).origin)
	var gauche := repere*(liens[d._genou_g]*s.get_bone_global_rest(d._genou_g).origin)
	var droite := repere*(liens[d._genou_d]*s.get_bone_global_rest(d._genou_d).origin)
	var pg := repere*(liens[d._pied_g]*s.get_bone_global_rest(d._pied_g).origin)
	var pd := repere*(liens[d._pied_d]*s.get_bone_global_rest(d._pied_d).origin)
	gauche.y -= d.pression.x
	droite.y -= d.pression.y
	var au_sol := float(d.sol)
	var part := Plis.part_pliee(bassin,gauche,droite,au_sol)
	for i in points.size():
		var y := repos[4*i+1]
		var piece := roundi(matieres[i].y)
		if part>0:
			var pr := Vector3(repos[4*i],y,repos[4*i+2])
			var origine := repere*points[i]
			if piece==2 and y<.982:
				points[i] = t*origine.lerp(Plis.manche_pliee(origine,(repere.basis*normales[i]).normalized(),pr),part)
			elif piece==9:
				points[i] = t*origine.lerp(Plis.pied_plie(origine,pr,gauche,droite,pg,pd,roundf(matieres[i].x)),part)
				var croisement := Plis.en_tailleur(bassin,gauche,droite,au_sol)
				if croisement>0:
					points[i] = t*Plis.dessous_tailleur(repere*points[i],croisement)
			elif piece==6:
				points[i] = t*origine.lerp(Plis.noeud_plie(origine,pr),part)
		if piece!=1 and piece!=4 and piece!=5 and piece!=8 and piece!=10:
			continue
		var r := Vector2(repos[4*i],repos[4*i+2])
		if piece==5 and y>0.36 and y<1.46:
			var ampleur := smoothstep(0.36,0.86,y)*(1.0-smoothstep(1.07,1.36,y))
			var angle_pan := signf(r.x)*ampleur*clampf((0.26-r.y)*2.55,0,1.08)
			var pan := r.rotated(angle_pan)
			var galbe := smoothstep(1.05,1.18,y)*(1.0-smoothstep(1.34,1.46,y))
			var epaule := 0.041*signf(pan.x)*smoothstep(0.14,0.25,absf(pan.x))*galbe
			points[i] += t.basis*Vector3(pan.x-r.x+epaule,0,pan.y-r.y)
			r = pan
		var cible := points[i]
		if part>0.0 and y<1.015:
			var forme := Vector3(r.x,y,r.y)
			cible = t*Plis.pan_plie(repere*points[i],forme,bassin,gauche,droite,pg,pd,piece,repos[4*i+3],au_sol)
			var dessus := smoothstep(.52,.65,y)*(1.0-smoothstep(.87,1.015,y))*smoothstep(-.02,.13,-r.y)
			normales[i] = normales[i].lerp(t.basis*Vector3(0,1,-.16),.74*part*dessus).normalized()
			var croise := Plis.en_tailleur(bassin,gauche,droite,au_sol)
			if croise>0 and piece!=4:
				var avant := (repere.basis*normales[i]).normalized()
				normales[i] = (t.basis*Plis.normale_tailleur(avant,forme,bassin,gauche,droite,pg,pd,piece,repos[4*i+3],croise)).normalized()
			if part>=1 or y>=.955:
				points[i] = points[i].lerp(cible,part)
				continue
		if y>=0.955:
			continue
		var axe := r.normalized()
		var bas := clampf((0.49-y)/0.405,0,1)
		var g := gauche.lerp(pg,bas)
		var dr := droite.lerp(pd,bas)
		var vg := Vector2(g.x-bassin.x,g.z-bassin.z)
		var vd := Vector2(dr.x-bassin.x,dr.z-bassin.z)
		var cote := smoothstep(-0.092,0.092,(vg-vd).dot(axe))
		var contact := maxf(vg.dot(axe),vd.dot(axe))+0.091-0.013*bas
		if piece==5 or piece==8:
			contact+=0.028
		elif piece==10:
			contact+=0.020
		var j := roundi(axe.angle()*4/PI)&7
		var retard := lerpf(d._rayons[j]-d.RAYON,d._rayons[j+8]-d.OURLET,bas)*d._part
		var rayon := maxf(r.length()+retard,contact)
		if piece==5 or piece==8 or piece==10:
			rayon = maxf(rayon,lerpf(0.213,0.228,bas)+retard+(0.0 if piece==10 else 0.014))
		var tangente := axe.orthogonal()
		var glisse := vd.lerp(vg,cote).dot(tangente)*0.82*smoothstep(0,0.105,contact-r.length()+0.035)
		var tour := axe*rayon+tangente*glisse
		var h := y+lerpf(dr.y,g.y,cote)-lerpf(0.49,0.085,bas)+0.07*absf(g.z-dr.z)*bas+0.12*maxf(0,rayon-0.23)
		var but := t*Vector3(bassin.x+tour.x,maxf(0.014,h),bassin.z+tour.y)
		points[i] = points[i].lerp(but,clampf((0.955-y)/0.465,0,1)).lerp(cible,part)

## Secondes et millièmes depuis le départ du plan, sans police ni fenêtre.
const CHIFFRES := [0x7b6f,0x2492,0x73e7,0x73cf,0x5bc9,0x79cf,0x79ef,0x7249,0x7bef,0x7bcf]
func horodater(pas: int) -> void:
	var ms := roundi(pas*1000.0/60)
	var encre := Color("fbcc72")
	image.fill_rect(Rect2i(9,9,42,16),Color("25353c"))
	image.fill_rect(Rect2i(21,20,2,2),encre)
	for i in 4:
		var dessin: int = CHIFFRES[ms%10]
		ms /= 10
		for k in 15:
			if dessin & (1 << (14-k)):
				image.fill_rect(Rect2i(39-i*8+2*(k%3)-(4 if i==3 else 0),12+2*(k/3),2,2),encre)

## Épreuve du cheval dans le même tampon de profondeur que le cavalier.
func monture(os: Skeleton3D) -> void:
	var couleurs := preload("res://cheval/outils/profil.gd").new()
	for nom: String in ["Corps","Crins"]:
		var m := os.get_node(NodePath(nom)) as MeshInstance3D
		var a := m.mesh.surface_get_arrays(0)
		var p: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
		var mat: PackedVector2Array = a[Mesh.ARRAY_TEX_UV2]
		var c: PackedColorArray = a[Mesh.ARRAY_COLOR]
		var poids: PackedFloat32Array = a[Mesh.ARRAY_WEIGHTS]
		var rang: PackedInt32Array = a[Mesh.ARRAY_BONES]
		var nombre := rang.size()/p.size()
		var poses: Array[Transform3D] = []
		for i in m.skin.get_bind_count():
			poses.append(os.get_bone_global_pose(i)*m.skin.get_bind_pose(i))
		for i in p.size():
			var v := Vector3.ZERO
			var total := 0.0
			for j in nombre:
				var k := nombre*i+j
				if poids[k]>0:
					v += (poses[rang[k]]*p[i])*poids[k]
					total += poids[k]
			if nom=="Corps" and mat[i].x<.5:
				c[i] = couleurs._robe(p[i])*lerpf(.72,1.0,c[i].a)
			elif nom=="Corps" and mat[i].x>3.5:
				c[i] = Color("201618")
			p[i] = v/maxf(.0001,total)
		a[Mesh.ARRAY_VERTEX] = p
		a[Mesh.ARRAY_COLOR] = c
		_decor(a,objectif*os.global_transform)
