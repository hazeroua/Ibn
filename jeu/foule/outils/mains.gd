extends "res://foule/outils/marche_essai.gd"
## node outils/godot.mjs lancer res://foule/outils/mains.tscn 200 [--souk] [--contacts]
## --contacts conserve les mêmes contrôles et réserve le journal aux traversées.
## Deux poignets à moins de 6 cm et orientations des deux mains à moins de 30°.
## Comparaison dans le repère du thorax, après les modificateurs, sans numéro de pose.
const SOUK := preload("res://foule/outils/essai_foule.gd").SOUK
const N := 40
const PAS := 30 * 180
var foule: Foule
var contacts := "--contacts" in OS.get_cmdline_user_args()
var groupe: Array[Trace] = []
var cout := PackedInt32Array()
var nb := 0
var proches := 0
var doubles := 0
var surgis := 0
var disparus := 0
var pic := 0
var appels := 0
var communs := 0
var traverses := 0
var signales := {}
var paires := {}
var repos := 0
var repetitions := 0
var synchrones := 0
var accord := PackedInt32Array()
var creux := PackedFloat32Array()
var sommet := PackedFloat32Array()

class Trace:
	var p: PassantFoule
	var s: Skeleton3D
	var torse: int
	var gauche: int
	var droite: int
	var g: Transform3D
	var d: Transform3D
	var pos: Vector3
	var objet: Mesh
	var present := false
	var serie := 0
	var dernier := &""
	var geste := &""
	var lu := false
	var pied_g: int
	var pied_d: int
	var foulee := 0.0

	func _init(qui: PassantFoule) -> void:
		p = qui
		s = p.corps.squelette
		torse = s.find_bone("torse")
		gauche = s.find_bone("mainG")
		droite = s.find_bone("mainD")
		pied_g = s.find_bone("piedG")
		pied_d = s.find_bone("piedD")
		s.skeleton_updated.connect(lire)

	func lire() -> void:
		var inv := s.get_bone_global_pose(torse).affine_inverse()
		g = inv * s.get_bone_global_pose(gauche)
		d = inv * s.get_bone_global_pose(droite)
		foulee = s.get_bone_global_pose(pied_g).origin.z - s.get_bone_global_pose(pied_d).origin.z
		lu = true

	func meme(t: Trace) -> bool:
		return g.origin.distance_squared_to(t.g.origin) < 0.0036 and d.origin.distance_squared_to(t.d.origin) < 0.0036 and g.basis.get_rotation_quaternion().angle_to(t.g.basis.get_rotation_quaternion()) < PI/6 and d.basis.get_rotation_quaternion().angle_to(t.d.basis.get_rotation_quaternion()) < PI/6

func jouer() -> void:
	foule = find_children("*", "Foule", true, false)[0] as Foule
	Engine.physics_ticks_per_second = 30
	if "--souk" in OS.get_cmdline_user_args():
		(Monde.heros as Heros).placer(SOUK, 0)
	await pas(100)
	var presents := {}
	for p in foule.gens:
		var cle := p.geste.style.objet
		presents[cle] = presents.get(cle,0)+1
		groupe.append(Trace.new(p))
	print("Accessoires personnels ",presents)
	await pas(36)
	groupe.sort_custom(_avant)
	groupe.resize(N)
	cout.resize(PAS)
	accord.resize(N*N)
	creux.resize(N*N)
	sommet.resize(N*N)
	for i in PAS:
		if i:
			await get_tree().physics_frame
		cout[i] = foule.cout_us
		mesurer(i == 0)
		if i == 0:
			instant()
	cout.sort()
	print("Traversées ", traverses)
	print("Doubles au repos ",repos)
	print("Paires-pas ", proches, ", doubles ", doubles, ", gestes communs ", communs, ", répétitions ", repetitions, ", apparus ", surgis, ", disparus ", disparus, ", pic triangles/appels accessoires ", pic, "/", appels, ", médiane/p95 µs ", cout[PAS/2], "/", cout[PAS*95/100])
	voir("aucun double ni répétition", proches > PAS and doubles + communs + repetitions == 0, doubles)
	voir("foulées en phase pendant une demi-seconde", synchrones == 0, synchrones)
	voir("mains hors du buste habillé", traverses == 0, traverses)
	voir("objets continus", surgis + disparus == 0, surgis + disparus)

func _avant(a: Trace, b: Trace) -> bool:
	return a.p.global_position.distance_squared_to(Monde.heros.global_position) < b.p.global_position.distance_squared_to(Monde.heros.global_position)

func mesurer(debut: bool) -> void:
	var triangles := 0
	var outils := 0
	nb = 0
	for i in N:
		var t := groupe[i]
		var p := t.p
		if not p.visible:
			t.present = false
			for j in i:
				accord[i*N+j] = 0
			continue
		nb += 1
		t.pos = p.global_position
		if not t.lu or p.corps._niveau > 0:
			t.lire()
		if traverse(t.g) or traverse(t.d):
			traverses += 1
			if not signales.has(p.numero):
				signales[p.numero] = true
				print("Proximité ",description(p), t.g.origin,t.d.origin)
				if contacts:
					print("Distance ",p.corps.distance," m, partage ",p.corps.partage," lot ",p.corps.en_lot," hors champ ",p.corps._hors_champ)
		var outil := p.geste._objet
		var m := outil.mesh if outil.visible else null
		if p.corps._marteau and p.corps._marteau.visible:
			m = (p.corps._marteau.get_child(0) as MeshInstance3D).mesh
		if m:
			outils += 1
			@warning_ignore("integer_division")
			triangles += (m as ArrayMesh).surface_get_array_len(0) / 3
		var grain := p.geste.pincee
		if grain and grain.is_visible_in_tree():
			outils+=1
			triangles+=int((grain.mesh as ArrayMesh).surface_get_array_len(0)/3.0)
		if t.present and m != t.objet:
			surgis += int(m != null)
			disparus += int(t.objet != null)
		t.objet = m
		t.present = true
		t.geste = p.geste.nom if p.geste.active and p.geste.temps > 0 else &""
		if p.geste.serie != t.serie:
			t.serie = p.geste.serie
			repetitions += int(not debut and t.dernier == p.geste.dernier)
			t.dernier = p.geste.dernier
		for j in i:
			var u := groupe[j]
			if not u.present or t.pos.distance_squared_to(u.pos) >= 100:
				accord[i*N+j] = 0
				continue
			proches += 1
			var indice := i*N+j
			if sabote and debut:
				t.g = u.g
				t.d = u.d
			# Les pieds se croisent brièvement. Seul un accord prolongé compte.
			if p.corps._marche > .7 and u.p.corps._marche > .7 and absf(t.foulee-u.foulee) < .02:
				# Hors champ un même échantillon peut durer 15 pas.
				# Exiger aussi un déplacement de 10 cm des pieds l'un par rapport à l'autre.
				if accord[indice] == 0:
					creux[indice] = t.foulee
					sommet[indice] = t.foulee
				creux[indice] = minf(creux[indice],t.foulee)
				sommet[indice] = maxf(sommet[indice],t.foulee)
				accord[indice] += 1
				if accord[indice] >= 15 and sommet[indice]-creux[indice] > .1:
					synchrones += 1
					accord[indice] = 0
			else:
				accord[indice] = 0
			if t.meme(u):
				doubles += 1
				if p.corps._marche==0 and u.p.corps._marche==0 and t.geste==&"" and u.geste==&"":
					repos += 1
				var paire := Vector2i(p.numero,u.p.numero)
				if not contacts and not paires.has(paire):
					paires[paire] = true
					print(description(p), description(u.p))
					print("Paire ", p.numero, " ", u.p.numero, " ", t.g.origin, t.d.origin, " ", u.g.origin, u.d.origin)
			if t.geste != &"" and t.geste == u.geste:
				communs += 1
	pic = maxi(pic, triangles)
	appels = maxi(appels, outils)

func instant() -> void:
	var films := {}
	var poses: Array[Trace] = []
	var partages := 0
	for t in groupe:
		if not t.present:
			continue
		var cle := t.geste if t.geste != &"" else t.p.corps._etat
		films[cle] = films.get(cle, 0) + 1
		var partage := false
		for u in groupe:
			if t != u and u.present and t.meme(u):
				if not contacts and t.p.numero < u.p.numero:
					print("Même pose à distance ",description(t.p),description(u.p))
				partage = true
				break
		partages += int(partage)
		var nouveau := true
		for u in poses:
			if t.meme(u):
				nouveau = false
				break
		if nouveau:
			poses.append(t)
	print("Instant ", nb, " films ", films, " personnes avec sosie ", partages, " poses ", poses.size())
	voir("échantillon complet", nb == N, nb)

func description(p: PassantFoule) -> Array:
	var g := p.geste
	return [p.numero,p.corps._niveau,p.corps._etat,g.nom,g.style.ampleur,g.style.lenteur,g._charge,g._poids]

func traverse(main: Transform3D) -> bool:
	var bout := main * Vector3(0,-.157,0)
	var a := Vector2(main.origin.x/.225,main.origin.z/.175)
	var b := Vector2(bout.x/.225,bout.z/.175)
	return Geometry2D.get_closest_point_to_segment(Vector2.ZERO,a,b).length_squared() < 1
