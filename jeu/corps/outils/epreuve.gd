extends RefCounted
## Épreuve logicielle pour le serveur factice de Godot. Les tableaux viennent
## des mêmes ArrayMesh et les poses du dernier modificateur du squelette.
## Le vent et les reflets du ciel restent propres au rendu 3D.
const COTE := 768
var largeur: int
var hauteur: int
var taille: float
var objectif: Transform3D
var lampe: Basis
var ombre: bool
var profondeur := PackedFloat32Array()
var occultation := PackedFloat32Array()
var image: Image
var points := PackedVector3Array()
var teintes := PackedVector3Array()
var normales := PackedVector3Array()
var matieres := PackedVector2Array()
var indices := PackedInt32Array()
var liens: Array[Transform3D] = []
var tete: Basis
var phase := 0.0
var clin := 0.0
var irisations := PackedVector3Array()
var repere_peau := PackedVector3Array()
var sous_paupiere := PackedFloat32Array()

var marteau: Transform3D
var palette: Jour
var jour := Vector3(-0.81,0.63,0.9).normalized()
static var sillons: Array[Image] = []
static var fils: Array[Image] = []
var patron := PackedVector2Array()
var couches := PackedInt32Array()


func _cartes() -> void:
	if not sillons.is_empty():
		return
	for nom: String in ["sillons","tissages"]:
		var planche := load("res://corps/donnees/%s.res" % nom) as Planches
		for source in planche.images:
			var copie := source.duplicate() as Image
			copie.decompress()
			copie.clear_mipmaps()
			if nom == "sillons":
				sillons.append(copie)
			else:
				copie.resize(128,128,Image.INTERPOLATE_LANCZOS)
				fils.append(copie)


func tirer(personnes: Array[CorpsAnime], camera: Camera3D, dimensions: Vector2i, abri: bool, matin: Jour) -> Image:
	palette = matin
	_cartes()
	largeur = dimensions.x
	hauteur = dimensions.y
	taille = camera.size
	ombre = abri
	objectif = camera.global_transform.affine_inverse()
	objectif.origin.z += 2.4
	lampe = Basis.looking_at(-jour).transposed()
	profondeur.resize(largeur * hauteur)
	profondeur.fill(-10.0)
	occultation.resize(COTE*COTE)
	occultation.fill(-10.0)
	image = Image.create_empty(largeur, hauteur, false, Image.FORMAT_RGB8)
	var haut := Color("394440") if ombre else Color("b99069")
	var bas := Color("191d1b") if ombre else Color("735038")
	for y in hauteur:
		var col := haut.lerp(bas,float(y)/hauteur)
		if taille > 1.0 and y > hauteur*0.91:
			col = Color("b59979")
		image.fill_rect(Rect2i(0,y,largeur,1),col)
	var poses: Array = []
	for c in personnes:
		var s := c.squelette
		var m := c._drape.maille
		var pose := []
		poses.append(pose)
		s.skeleton_updated.connect(_lier.bind(s,m.skin,pose), CONNECT_ONE_SHOT)
		s.advance(0.016)
	await camera.get_tree().process_frame
	await camera.get_tree().process_frame
	for i in personnes.size():
		var c := personnes[i]
		var m := c._drape.maille
		if poses[i].is_empty():
			_lier(c.squelette,m.skin,poses[i])
		liens = poses[i][0]
		tete = poses[i][1]
		marteau = poses[i][2]
		if taille > 1.0:
			for cote: String in ["piedG","piedD"]:
				var id := c.squelette.find_bone(cote)
				var pied := liens[id] * c.squelette.get_bone_global_rest(id).origin
				_contact(Vector2(pied.x, -pied.y + 0.084*c.echelle))
		phase = c.phase
		clin = c._drape.clignement
		_preparer(m.mesh, c._drape.mimique)
		_tracer(true)
		_tracer(false)
		if c._marteau and c._marteau.visible:
			var outil := c._marteau.get_child(0) as MeshInstance3D
			marteau = marteau * outil.transform
			_preparer(outil.mesh, Vector4.ZERO, true)
			_tracer(false)
	return image


func _contact(pied: Vector2) -> void:
	var pas := hauteur / taille
	var centre := pied * pas + Vector2(largeur,hauteur)*0.5
	for y in range(maxi(0,int(centre.y-0.032*pas)),mini(hauteur,int(centre.y+0.032*pas))):
		for x in range(maxi(0,int(centre.x-0.19*pas)),mini(largeur,int(centre.x+0.19*pas))):
			var q := (Vector2(x,y)-centre)/pas
			var rayon := q.x*q.x*109.0 + q.y*q.y*4200.0
			image.set_pixel(x,y,image.get_pixel(x,y).darkened(0.54*exp(-rayon)))


func _lier(s: Skeleton3D, peau: Skin, pose: Array) -> void:
	liens = []
	liens.resize(s.get_bone_count())
	var repere := objectif * s.global_transform
	for i in liens.size():
		liens[i] = repere * s.get_bone_global_pose(i) * peau.get_bind_pose(i)
	tete = liens[s.find_bone("tete")].basis
	marteau = repere * s.get_bone_global_pose(s.find_bone("mainD"))
	for cote: String in ["oeilG","oeilD"]:
		liens.append(liens[s.find_bone(cote)])
	pose.append_array([liens,tete,marteau])


func _preparer(m: ArrayMesh, jeu: Vector4, outil := false) -> void:
	var a := m.surface_get_arrays(0)
	var pos: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	var nor: PackedVector3Array = a[Mesh.ARRAY_NORMAL]
	var col: PackedColorArray = a[Mesh.ARRAY_COLOR]
	indices = a[Mesh.ARRAY_INDEX] if not outil else PackedInt32Array()
	var os := PackedInt32Array()
	var poids := PackedFloat32Array()
	var un := PackedByteArray()
	var deux := PackedByteArray()
	var trois := PackedByteArray()
	var repos := PackedFloat32Array()
	var tissu := PackedVector2Array()
	if not outil:
		os = a[Mesh.ARRAY_BONES]
		poids = a[Mesh.ARRAY_WEIGHTS]
		un = a[Mesh.ARRAY_CUSTOM1]
		deux = a[Mesh.ARRAY_CUSTOM2]
		trois = a[Mesh.ARRAY_CUSTOM3]
		matieres = a[Mesh.ARRAY_TEX_UV]
		repos = a[Mesh.ARRAY_CUSTOM0]
		tissu = a[Mesh.ARRAY_TEX_UV2]
	else:
		matieres = PackedVector2Array()
		matieres.resize(pos.size())
	irisations.resize(pos.size())
	repere_peau.resize(pos.size())
	sous_paupiere.resize(pos.size())
	points.resize(pos.size())
	patron.resize(pos.size())
	couches.resize(pos.size())
	couches.fill(-1)
	normales.resize(pos.size())
	teintes.resize(pos.size())
	var pli := clin
	if not outil:
		var axes := tete.transposed() * -(liens[-2].basis.z+liens[-1].basis.z)
		pli -= (1.0-pli)*clampf(axes.y*0.5,-0.156,0.156)*0.64
		pli = lerpf(0.044*jeu.z-0.079*jeu.w,1.0,pli)
	for i in pos.size():
		var p := Vector3.ZERO
		var n := Vector3.ZERO
		var k := 4*i
		var t := col[i]
		var base := Vector3(t.r,t.g,t.b)
		if outil:
			indices.append(i)
			p = marteau * pos[i]
			n = marteau.basis * nor[i]
			base *= base
		else:
			for j in 4:
				var poids_os := poids[k+j]
				if poids_os > 0.0001:
					var lien := liens[os[k+j]]
					p += (lien * pos[i]) * poids_os
					n += (lien.basis * nor[i]) * poids_os
			var genre := roundi(matieres[i].x)
			if genre == 16 and phase > 0.0:
				base *= Vector3.ONE*(1.0+0.19*(fposmod(phase*7.23,1.0)-0.5))+Vector3(0.042,-0.021,-0.077)*(fposmod(phase*19.71,1.0)-0.5)
			if genre == 16 and matieres[i].y > 0.05:
				repere_peau[i] = Vector3(repos[k],repos[k+1],repos[k+2])
				patron[i] = Vector2(0.5+atan2(-repos[k],-repos[k+2])/3.4,(repos[k+1]-1.452)/0.3)
				couches[i] = roundi(10.0*matieres[i].y)-1
			elif genre == 5:
				patron[i] = Vector2(tissu[i].x, repos[k+1])*16.0
				couches[i] = floori(tissu[i].y)-1
			elif genre == 19:
				var axe := tete.transposed() * -liens[-2 if repos[k]<0 else -1].basis.z
				var mouvement := repos[k+3]*pli
				p += tete.y*mouvement*0.001
				patron[i] = tissu[i] + Vector2(0,mouvement) - Vector2(axe.x,axe.y)*12.25
				irisations[i] = base
				var coin := smoothstep(7.0,12.8,absf(tissu[i].x))
				base = Vector3(0.22,0.20,0.17).lerp(Vector3(0.12,0.055,0.033),coin) * repos[k+2] * (1.0-0.5*coin)
				sous_paupiere[i] = repos[k+1]*(1.0-pli)
			elif genre == 21:
				base *= smoothstep(0.39,0.64,jeu.x)
			if genre == 18:
				var pente := repos[k]*(1.0+2.6*(1.55-repos[k+1]))+0.006*sin(29.0*repos[k+1]+71.0*repos[k])
				patron[i] = Vector2(pente,0)
			if genre == 16:
				p += tete * Vector3(tissu[i].x,tissu[i].y,repos[k+3])*pli
			if genre == 16 or genre == 18 :
				var v := Vector3(un[k],un[k+1],un[k+2])-Vector3.ONE*128.0
				var w := Vector3(un[k+3],deux[k],deux[k+1])-Vector3.ONE*128.0
				var x := Vector3(deux[k+2],deux[k+3],trois[k])-Vector3.ONE*128.0
				var z := Vector3(trois[k+1],trois[k+2],trois[k+3])-Vector3.ONE*128.0
				p += tete * (v * (0.00029*jeu.x) + (w*jeu.y+x*jeu.z+z*jeu.w)*0.00009)
			if matieres[i].y == 5.0 and base.z > 1.15 * base.x:
				base *= 1.55
		points[i] = p
		normales[i] = n.normalized()
		teintes[i] = base


func _tracer(carte: bool) -> void:
	var largeur_cible := COTE if carte else largeur
	var hauteur_cible := COTE if carte else hauteur
	var centre := Vector3(largeur_cible*0.5, hauteur_cible*0.5,0)
	var pas := (COTE / (taille*1.6)) if carte else (hauteur / taille)
	var echelle := Vector3(pas,-pas,1)
	var projetes := PackedVector3Array()
	projetes.resize(points.size())
	for i in points.size():
		projetes[i] = centre + echelle * (lampe * points[i] if carte else points[i])
	var tampon := occultation if carte else profondeur
	var cle := palette.ciel * (palette.hemi*0.82) if ombre else palette.astre * (palette.force*0.201)
	var lumiere := Vector3(cle.r,cle.g,cle.b)
	var ciel := (palette.ciel.lerp(palette.sol,0.41)*palette.hemi)
	var ambiant := Vector3(ciel.r,ciel.g,ciel.b) * (0.95 if ombre else 1.08)
	var vers := (jour + Vector3.BACK).normalized()
	var reflet := Vector2(5.8*vers.x,4.2*vers.y)
	var texel := COTE/(taille*1.6)
	var seuil := maxf(0.002, 2.4 / texel)
	for f in range(0,indices.size(),3):
		var ia := indices[f]
		var ib := indices[f+1]
		var ic := indices[f+2]
		var a := projetes[ia]
		var b := projetes[ib]
		var c := projetes[ic]
		var x0 := maxi(0,ceili(minf(a.x,minf(b.x,c.x))))
		var x1 := mini(largeur_cible-1,floori(maxf(a.x,maxf(b.x,c.x))))
		if x1 < x0:
			continue
		var y0 := maxi(0,ceili(minf(a.y,minf(b.y,c.y))))
		var y1 := mini(hauteur_cible-1,floori(maxf(a.y,maxf(b.y,c.y))))
		if y1 < y0:
			continue
		var u := b-a
		var v := c-a
		var d := u.x*v.y-u.y*v.x
		if absf(d) < 0.00001:
			continue
		var du := v.y/d
		var dv := -u.y/d
		var genre := roundi(matieres[ia].x)
		var peau := genre == 16
		var oeil := genre == 19
		var couche := couches[ia]
		var age := (matieres[ia].x-16.0)*2.5
		var eclat := 0.19*(1.0-smoothstep(0.0007,0.0011,1.0/pas)) if oeil else (0.016 if peau else 0.008)
		var puissance := 17.0 if peau else 5.0
		for y in range(y0,y1+1):
			var debut_u := ((x0-a.x)*v.y-(y-a.y)*v.x)/d
			var debut_v := ((y-a.y)*u.x-(x0-a.x)*u.y)/d
			for x in range(x0,x1+1):
				var s := debut_u + du*(x-x0)
				var t := debut_v + dv*(x-x0)
				var r := 1.0-s-t
				if s < -0.00001 or t < -0.00001 or r < -0.00001:
					continue
				var z := a.z+s*u.z+t*v.z
				var j := y*largeur_cible+x
				if z <= tampon[j]:
					continue
				tampon[j] = z
				if carte:
					continue
				var n := (normales[ia]*r + normales[ib]*s + normales[ic]*t).normalized()
				if n.z < 0:
					n = -n
				var albedo := teintes[ia]*r + teintes[ib]*s + teintes[ic]*t
				var cornee := 0.0
				if oeil:
					var uv := patron[ia]*r + patron[ib]*s + patron[ic]*t
					var rayon := uv.length()
					var iris := irisations[ia]*(0.065+0.935*smoothstep(2.0,2.7,rayon))*(1.0-0.77*smoothstep(4.6,5.8,rayon))
					iris *= 0.68+0.38*smoothstep(-1.0,3.8,-uv.y)
					albedo = iris.lerp(albedo,smoothstep(5.55,6.29,rayon))
					var bord_haut := sous_paupiere[ia]*r+sous_paupiere[ib]*s+sous_paupiere[ic]*t
					albedo *= 0.57+0.43*smoothstep(0.0,2.1,bord_haut)
					cornee = eclat*smoothstep(0.1,1.6,bord_haut)*(1.0-smoothstep(0.18,0.77,uv.distance_to(reflet)))
				elif peau and couche >= 0 and couche < 3 and taille < 1:
					var uv := patron[ia]*r + patron[ib]*s + patron[ic]*t
					if uv.x > 0.09 and uv.x < 0.91 and uv.y > 0.25 and uv.y < 0.94:
						var pli := sillons[0].get_pixel(4+(couche%2)*256+int(uv.x*248),4+(couche>>1)*256+int(uv.y*248))
						albedo *= 1.0 - minf(0.12,0.29*age*pli.b)
						n = (n+Vector3(pli.r-0.502,pli.g-0.502,0).limit_length(0.07)*age).normalized()
						var repere := repere_peau[ia]*r+repere_peau[ib]*s+repere_peau[ic]*t
						var abscisse := (absf(repere.x)-0.0105)/0.043
						if repere.z < -0.034 and repere.y > 1.64 and repere.y < 1.68 and abscisse > -0.02 and abscisse < 1.07:
							var h := repere.y-1.658-0.0047*sin(PI*abscisse)+0.0028*abscisse+0.00038*sin(12.0*abscisse)
							var sourcil := smoothstep(-0.02,0.19,abscisse)*(1.0-smoothstep(0.72,1.07,abscisse))*(1.0-smoothstep(0.0004,0.0058-0.0025*abscisse,absf(h)))
							albedo *= 1.0-sourcil*(0.88-0.27*age)
				elif genre == 5 and couche >= 0 and couche < 8 and taille < 1:
					var uv := patron[ia]*r + patron[ib]*s + patron[ic]*t
					var fil := fils[couche].get_pixel(floori(uv.x*128)&127,floori(uv.y*128)&127)
					albedo *= 1.0 + 0.47*(fil.b-0.5) + 0.26*(fil.a-0.5)
					n = (n+Vector3(fil.r-0.5,fil.g-0.5,0)*0.82).normalized()
				if genre == 18 and taille < 1:
					var abscisse := patron[ia].x*r + patron[ib].x*s + patron[ic].x*t
					albedo *= 1.0 + 0.084*cos(371.0*abscisse)+0.045*sin(712.0*abscisse)
				var q := lampe * (points[ia]*r + points[ib]*s + points[ic]*t)
				var xp := roundi(COTE*0.5+q.x*texel)
				var yp := roundi(COTE*0.5-q.y*texel)
				var jour_local := 1.0
				if xp > 0 and xp < COTE-1 and yp > 0 and yp < COTE-1:
					var o := xp+yp*COTE
					var niveau := q.z+seuil
					var couvert := int(occultation[o]>niveau) + int(occultation[o+1]>niveau) + int(occultation[o-1]>niveau)
					couvert += int(occultation[o+COTE]>niveau) + int(occultation[o-COTE]>niveau)
					jour_local = 1.0 - (0.117 if peau else 0.166)*couvert
				var diffuse := maxf(0,n.dot(jour))
				var brillance := cornee if oeil else pow(maxf(0,n.dot(vers)),puissance)*eclat
				var bord := maxf(0,0.73*n.x+0.59*n.y-0.44*n.z)
				if peau:
					diffuse = lerpf(diffuse,maxf(0.0,(n.dot(jour)+0.2)/1.2),0.12)
				var teinte := albedo * (ambiant*(0.98+0.18*n.y) + lumiere*diffuse*jour_local + Vector3(0.29,0.19,0.11)*bord)
				teinte += lumiere * (brillance * jour_local)
				image.set_pixel(x,y,Color(teinte.x,teinte.y,teinte.z).linear_to_srgb())
	if carte:
		occultation = tampon
	else:
		profondeur = tampon
