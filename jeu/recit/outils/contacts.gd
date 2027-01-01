extends RefCounted
## Mesurer après les modificateurs, avant que le moteur ne restaure la pose de base.
## Humérus, avant-bras, paume puis phalanges. Longueurs en mètres.
const RAYON := [.053,.041,.032,.014]
class Membre:
	var s: Skeleton3D
	var os := PackedInt32Array()
	var p := PackedVector3Array()
	var empreinte := preload("res://recit/outils/empreinte.gd").new()
	var cible := Vector3.INF
	var dessus := false
	var genou_g := Vector3.ZERO
	var genou_d := Vector3.ZERO
	var tibias := Vector2i.ZERO
	var vu := false
	var acteur: Node3D
	func installer(c: CorpsAnime) -> void:
		s = c.squelette
		acteur = c.get_parent()
		for cote: String in ["G","D"]:
			for nom: String in ["bras","avantBras","main","majeur1","majeur3"]:
				os.append(s.find_bone(nom+cote))
		tibias = Vector2i(s.find_bone("tibiaG"),s.find_bone("tibiaD"))
		p.resize(os.size())
		s.skeleton_updated.connect(relever)
	func relever() -> void:
		vu = true
		if cible.is_finite():
			empreinte.prendre(s,cible,dessus)
			cible = Vector3.INF
		for i in os.size():
			p[i] = s.to_global(s.get_bone_global_pose(os[i]).origin)
		if s.get_parent().pose==&"assis":
			genou_g = s.to_global(s.get_bone_global_pose(tibias.x).origin)
			genou_d = s.to_global(s.get_bone_global_pose(tibias.y).origin)

var personnes: Array[Membre] = []
var cercle: Dictionary[String,Membre] = {}
var bras := INF
var mains := INF
var touche := INF
var bouche := 0.0
var passages := 0
var lignes := 0
var marges := {}
var ecart_genoux := INF
var peau := INF
var lieu := ""
var pire := ""
var pertes := {}
var detail := false

func installer(r: Node) -> void:
	for c: CorpsAnime in [r.mise.ibn,r.rachid.corps,r.acteurs.hamdan.corps,r.acteurs.garde.corps]:
		var fiche := Membre.new()
		fiche.installer(c)
		personnes.append(fiche)
	if r.deux:
		for id: String in r.matin.cercle.gens:
			var fiche := Membre.new()
			fiche.installer(r.matin.cercle.gens[id].corps)
			personnes.append(fiche)
			cercle[id] = fiche

func mesurer(r: Node) -> void:
	if not r.mise or r.fin:
		return
	passages += 1
	lieu = r.id
	if r.ligne>=0 and r.ligne<r.dialogue.size() and r.mise.plan!="ciel" and r.temps>.2:
		var qui: String = r.dialogue[r.ligne].qui
		var fiche := personnes[0 if qui=="ibn" else (2 if qui=="hamdan" else 1)]
		if cercle.has(qui):
			fiche = cercle[qui]
		var vue: Camera3D = r.mise.camera
		var encre: Node2D = r.ecran.encre
		lignes = maxi(lignes,encre.lignes.size())
		const PAUMES := [3,8]
		for i in PAUMES:
			var uv := vue.unproject_position(fiche.p[i])/vue.get_viewport().get_visible_rect().size
			var marge: float = .5+encre.haut/1080.0-uv.y
			var cle: String = lieu+qui
			marges[cle] = minf(marges.get(cle,INF),marge)
	for i in personnes.size():
		var a := personnes[i]
		if not a.vu or not a.acteur.visible:
			continue
		for j in range(i+1,personnes.size()):
			var b := personnes[j]
			if b.vu and b.acteur.visible and a.acteur.global_position.distance_squared_to(b.acteur.global_position)<4:
				var dernier := minf(bras,mains)
				_comparer(a,b,r.mise.assis and r.mise.pose_rachid.poids>.97)
				if minf(bras,mains)<0 and dernier>minf(bras,mains):
					var cle := lieu+str(a.acteur.name)+str(b.acteur.name)
					pertes[cle] = [minf(bras,mains),a.acteur.global_position,b.acteur.global_position]
	if r.mise.assis:
		if r.temps>1 and r.mise.plan!="ciel":
			var gauche := personnes[0].genou_g
			var droite := personnes[1].genou_d
			ecart_genoux = minf(ecart_genoux,gauche.distance_to(droite))
		bouche = maxf(bouche,r.mise.pose_rachid.ouverture)
		if r.mise.pose_rachid.poids>.99 and not is_finite(peau):
			if personnes[0].empreinte.y.is_empty():
				personnes[0].cible = r.mise.pose_ibn.cible
				personnes[1].cible = personnes[0].cible
				personnes[1].dessus = true
			elif not personnes[1].empreinte.y.is_empty():
				peau = personnes[0].empreinte.ecart(personnes[1].empreinte)
		if detail and r.temps>3 and r.temps<3.02:
			for m: Membre in [personnes[0],personnes[1]]:
				print("Distance aux genoux ",m.acteur.name," ",m.genou_g.distance_to(m.p[3])," et ",m.genou_d.distance_to(m.p[8]))
		if detail and r.mise.pose_rachid.poids>.99:
			detail = false
			print("Articulations ",personnes[0].p," et ",personnes[1].p)

func _comparer(a: Membre,b: Membre,accord: bool) -> void:
	for i in 9:
		if i==4:
			continue
		for j in 9:
			if j==4:
				continue
			var d: float = _ecart(a.p[i],a.p[i+1],b.p[j],b.p[j+1])-RAYON[i%5]-RAYON[j%5]
			if i%5>=2 and j%5>=2:
				mains = minf(mains,d)
				if accord and i==2 and j==7:
					touche = minf(touche,d)
			elif d<bras:
				bras = d
				pire = "%s %d/%d" % [lieu,i,j]

func _ecart(a: Vector3,b: Vector3,c: Vector3,d: Vector3) -> float:
	var u := b-a
	var v := d-c
	var w := a-c
	var x := u.length_squared()
	var y := v.length_squared()
	var z := u.dot(v)
	var e := u.dot(w)
	var f := v.dot(w)
	var det := x*y-z*z
	var s := clampf((z*f-y*e)/det,0,1) if det>1e-12 else 0.0
	var t := clampf((s*z+f)/maxf(1e-12,y),0,1)
	s = clampf((t*z-e)/maxf(1e-12,x),0,1)
	return (w+s*u-t*v).length()
