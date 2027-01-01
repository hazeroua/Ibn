extends RefCounted
## Mesure diffuse linéaire avant exposition et effets d'écran. Une carte grise
## sans relief propre permet de séparer éclairage, teinture et occlusion.
const GRIS := 0.18
const NOMS := ["mur","sol","objet","habit","peau","silhouette","cheval","feuille","bête","meule"]
const CORPS := ["habit","peau","silhouette","cheval"]
const RETOUR := ["mur","objet","habit","peau","silhouette"]
const NATIFS := ["cheval","feuille","bête","meule"]

var feux := Ambiance.planches("feux")
var lumiere: Lumiere
var tons: Dictionary[StringName, Color]
var taille: Vector3
var table := Ambiance.planches("tables")

func _init(source: Lumiere) -> void:
	lumiere = source
	tons = source.get("tons")
	taille = Vector3(feux.images[0].get_width(), feux.images[0].get_height(), feux.images.size())

func _lire(pl: Planches, q: Vector3, dim: Vector3, debut := 0) -> Color:
	q = (q - 0.5*Vector3.ONE).clamp(Vector3.ZERO, dim - Vector3.ONE)
	var a := Vector3i(q)
	var b := (a+Vector3i.ONE).min(Vector3i(dim)-Vector3i.ONE)
	var f := q - Vector3(a)
	var x := lumiere._clarte._plan(pl.images[debut+a.z],a,b,f)
	var y := lumiere._clarte._plan(pl.images[debut+b.z],a,b,f)
	return x.lerp(y,f.z)

func developper(c: Color) -> float:
	var blanc := Lumiere.BLANC * Lumiere.BLANC
	var e := c * lumiere.pose
	e = (e * (Color.WHITE + e / blanc) / (Color.WHITE + e)).linear_to_srgb()
	var cote: int = table.infos["cote"]
	var index: int = table.infos["noms"].find(lumiere._image.nom)
	var rgb := _lire(table,Vector3(e.r,e.g,e.b)*cote,Vector3.ONE*cote,index*cote)
	return rgb.get_luminance()*255.0

func sources(p: Vector3, n: Vector3, direct: float) -> Dictionary:
	var j := lumiere.jour
	var h := lumiere._heure_vue
	var cle := n.dot(lumiere._cote)
	var sens := 1.0 + (1.0 - 0.5*j.nuit)*(0.52*cle - 0.20)
	var franc := 1.0 - j.nuit
	var q := (p+n-Clarte.ORIGINE)/Clarte.PAS
	var b := (q/taille).min(Vector3.ONE-q/taille)
	var bord := minf(b.x,b.z)
	var dedans := bord>0 and q.y<taille.y
	var poids := smoothstep(0,0.02,bord) if dedans else 0.0
	var c := lumiere._clarte.en(p+n)
	var ciel := lerpf(1,c.x*(1-0.42*c.x*franc),poids)
	var haut: Color = tons.am_terre.lerp(tons.am_ciel, 0.5+0.5*n.y)
	haut *= ciel*(sens+franc*(0.10-0.12*cle))
	var sol: Color = tons.am_sol * (0.5-0.5*n.y)
	var rebond: Color = tons.am_rebond * (c.y*(1.0-0.46*n.y))
	var toile: Color = tons.am_toile * (c.z*(0.35+0.65*maxf(cle,0)))
	var fond: Color = tons.am_nuit*((0.35+0.65*sqrt(c.x))*sens) if dedans else Color.BLACK
	var lampe := Color.BLACK
	if dedans and j.nuit>0:
		var f := _lire(feux,q,taille)
		var d := Vector3(f.r,f.g,f.b)*2.0-Vector3.ONE
		lampe = Color(1,0.62,0.3)*(f.a*f.a*14.0*j.nuit*((1-minf(d.length(),1))*0.4+maxf(n.dot(d)+0.12,0)))
	var incident := n.dot(lumiere.direction)
	var soleil := j.astre * (lumiere._direct * maxf(0,incident) * direct)
	var midi := smoothstep(7.5,9,h)*(1-smoothstep(15,16,h))
	var abri := 1.0 if incident<=0 else 1.0-smoothstep(0,0.45,direct)
	var retour: Color = tons.am_rebond*Color(1,1.06,1.15)*(0.078*midi*abri if dedans else 0.0)
	return {"ciel":haut,"sol":sol.lerp(rebond,poids),"toile":toile*poids,"fond":fond,"lampe":lampe,
		"soleil":soleil,"retour":retour,"air":tons.am_plein*(0.6+0.7*ciel),"part":ciel,
		"standard":j.ciel.lerp(j.sol,0.4)*j.hemi,"cle":cle,"normale":n,"p":p,
		"jour":smoothstep(0,0.12,incident)*smoothstep(0,0.55,direct)*franc}

func ancien(s: Dictionary, nom: String) -> Color:
	var indirect: Color = s.ciel+s.sol+s.toile+s.fond+s.lampe
	if nom == "meule":
		indirect = s.standard
	if nom in CORPS:
		indirect += s.air
	if nom in RETOUR:
		indirect += s.retour
	return (indirect+s.soleil)/PI

## Même trajet court que rebond.gdshaderinc. Le terme de contact de
## l'écran est inconnu sans rendu. Le gris de référence est sans occlusion.
func diffusion(s: Dictionary, y: float) -> Color:
	var n: Vector3 = s.normale
	var cote := n.x*lumiere._cote.z - n.z*lumiere._cote.x
	var voute: float = 0.93 + 0.48*s.cle + 0.62*cote
	var sombre := (1.0-smoothstep(0,0.18,y))*0.045/maxf(0.035,y)
	var terre: Color = tons.am_rebond*Color(1,1.06,1.15)*0.086+tons.am_terre*0.19
	var flux: Color = tons.am_plein*voute*(1.0-0.84*smoothstep(0.14,0.60,y))+terre*(0.84-0.52*n.y)
	var camera := lumiere.get_viewport().get_camera_3d()
	var profondeur := maxf(0.001,-camera.to_local(s.p).z)
	var soir: Color = tons.am_plein*(lumiere.jour.nuit*smoothstep(0.0625,0.125,1.0/profondeur)*(0.12+0.26*voute)/(0.045+y))
	return flux*(1.0+1.75*sombre)+soir

func apres(s: Dictionary, nom: String, y := GRIS, commun := false) -> Color:
	var base: Color = s.ciel+s.sol+s.toile+s.fond+s.lampe
	var apport := diffusion(s,y)
	var jour: float = s.jour
	var nuit := lumiere.jour.nuit
	if not commun and nom not in CORPS:
		apport *= 1.0-0.6*nuit
	if not commun and nom=="mur":
		var h := lumiere._heure_vue
		var fin := smoothstep(16.6,17.8,h)*(1-smoothstep(18.25,19.5,h))
		var teinte := Color(0.09, 0.175, 0.39).lerp(Color(0.71,0.79,0.88),smoothstep(0.13,0.50,s.part))
		apport *= Color.WHITE.lerp(teinte,fin)
	if nom in NATIFS:
		var astre := Jour.direction_lune(lumiere._heure_vue) if nuit>0.98 else Jour.direction_soleil(lumiere._heure_vue)
		jour = smoothstep(0,0.12,astre.dot(s.normale))*smoothstep(0.32,0.55,s.part)*(1-nuit)
	if nom=="peau":
		var distance := lumiere.get_viewport().get_camera_3d().global_position.distance_to(s.p)
		var doux: float = 0.83+0.38*s.cle-0.25*s.normale.y
		var crepuscule := nuit*(1-smoothstep(0.085,0.18,y))
		var dos: Color = tons.am_plein*(2.8*(1-smoothstep(0.035,0.14,y))+crepuscule*5)*doux
		dos += Color(0.30,0.19,0.105)*crepuscule*doux
		apport += (dos-base*0.25*smoothstep(0.21,0.40,y))*(1-smoothstep(8,12,distance))
	var plein := Color.BLACK
	if nom in CORPS:
		plein = s.air
	elif nom == "meule":
		plein = s.standard-base
		for i in 3:
			plein[i] += minf(maxf(-0.2*plein[i],0),s.soleil[i]*0.012)
	return (base+s.soleil+apport.lerp(plein,jour))/PI

func tissu(c: Color) -> Color:
	var y := c.get_luminance()
	var manque := maxf(0,0.06-y)
	return c+(c/maxf(y,0.003)+Color.WHITE*(1-minf(y/0.003,1)))*(manque*manque/0.12)

## Pigment réellement chargé, occlusion cuite comprise. Les lèvres, yeux,
## sourcils et cheveux ne doivent pas changer le choix de la joue médiane.
func echantillon(m: ArrayMesh, visage: bool, phase := 0.0, cape := false) -> Color:
	var a := m.surface_get_arrays(0)
	var couleurs: PackedColorArray = a[Mesh.ARRAY_COLOR]
	var uv: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
	var positions: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	var valeurs: Array[Color] = []
	for i in couleurs.size():
		if visage:
			if roundi(uv[i].x)!=16 or uv[i].y<=0.05 or uv[i].y>0.5:
				continue
			if positions[i].z > -0.035 or positions[i].y < 1.59:
				continue
		elif roundi(uv[i].x) not in [5,6] or (cape and roundi(uv[i].y)!=5):
			continue
		var nuance := couleurs[i]
		if phase>0 and nuance.a<0.9:
			var bain := fposmod(phase*19.71,1)-0.5
			var valeur := fposmod(phase*7.23,1)-0.5
			if visage:
				nuance *= Color.WHITE*(1.0+0.19*valeur)+Color(0.042,-0.021,-0.077)*bain
			elif roundi(uv[i].x)==5:
				nuance *= Color.WHITE*(1.0+0.41*valeur)+Color(0.59,0.11,-0.53)*bain
		if not visage and roundi(uv[i].y)==5 and nuance.b>1.15*nuance.r:
			nuance = Color(maxf(nuance.r,0.018),maxf(nuance.g,0.029),maxf(nuance.b,0.040))
		valeurs.append(nuance)
	if valeurs.is_empty():
		return Color.BLACK
	valeurs.sort_custom(func(a1: Color,b1: Color) -> bool: return a1.get_luminance()<b1.get_luminance())
	return valeurs[valeurs.size()>>1]

func ligne(s: Dictionary, saboter := false) -> Vector2:
	var valeurs := PackedFloat32Array()
	var ecart := 0.0
	for avant in [true,false]:
		var l := PackedStringArray()
		for nom: String in NOMS:
			var y := GRIS*ancien(s,nom).get_luminance()
			if not avant:
				var apres_y := GRIS*apres(s,nom).get_luminance()
				if saboter and nom == "habit":
					apres_y *= 0.5
				ecart = maxf(ecart,absf(apres_y/y-1.0))
				# Comparer la diffusion commune avant la retenue volontaire
				# des murs au soir et des surfaces inanimées la nuit.
				var commun := GRIS*apres(s,nom,GRIS,true).get_luminance()
				valeurs.append(commun*0.5 if saboter and nom=="habit" else commun)
				y = apres_y
			l.append("%.5f" % y)
		print("Avant " if avant else "Après ", " ".join(l))
	var apports := PackedStringArray()
	for k: String in ["ciel","sol","toile","fond","lampe","soleil","retour","air"]:
		apports.append("%s %.4f" % [k, GRIS*(s[k] as Color).get_luminance()/PI])
	print("Apports ", " ".join(apports)," | rebond commun %.4f" % (GRIS*diffusion(s,GRIS).get_luminance()*(1-s.jour)/PI))
	valeurs.sort()
	return Vector2(valeurs[-1]/valeurs[0]-1.0,ecart)

