class_name OssatureCheval
## Les os de Barq, communs à la fabrication et au jeu. Au repos, aucun os n'est tourné : seule sa place compte.
## Mesures écrites tête vers +Z, comme elles ont été relevées ; `place()` les tourne vers -Z, l'avant du jeu.

## Membres : antérieur gauche, antérieur droit, postérieur gauche, postérieur droit.
const MEMBRES: Array[StringName] = [&"AG", &"AD", &"PG", &"PD"]
## Hauteur et avancée de chaque articulation : coude, genou, boulet, sabot ; puis hanche, grasset, jarret, boulet, sabot.
const ANT: Array[Vector2] = [Vector2(0.93, 0.38), Vector2(0.5, 0.42), Vector2(0.175, 0.41), Vector2(0.075, 0.47)]
const POST: Array[Vector2] = [Vector2(1.12, -0.5), Vector2(0.83, -0.33), Vector2(0.56, -0.67), Vector2(0.18, -0.62), Vector2(0.075, -0.555)]
const ECART_ANT := 0.145
const ECART_POST := 0.14
const EPAULE := Vector2(1.36, 0.3)
## Pince des sabots, devant l'articulation : le point autour duquel le pied se lève.
const PINCE := 0.075
const CRINS := 5
const _CRETE: Array[Vector2] = [Vector2(1.461, 0.336), Vector2(1.563, 0.458), Vector2(1.668, 0.572), Vector2(1.757, 0.682), Vector2(1.795, 0.796)]
const _PORTE_CRIN: Array[StringName] = [&"cou1", &"cou1", &"cou2", &"cou2", &"tete"]


static func place(p: Vector3) -> Vector3:
	return Vector3(-p.x, p.y, -p.z)


## Nom, parent, place : tête vers +Z, x positif à gauche.
static func plan() -> Array:
	var o := [
		[&"racine", &"", Vector3.ZERO], [&"corps", &"racine", Vector3(0, 1.15, 0)],
		[&"bassin", &"corps", Vector3(0, 1.22, -0.5)], [&"tronc", &"corps", Vector3(0, 1.2, -0.05)], [&"poitrail", &"corps", Vector3(0, 1.18, 0.4)],
		[&"cou1", &"poitrail", Vector3(0, 1.22, 0.54)], [&"cou2", &"cou1", Vector3(0, 1.54, 0.8)], [&"tete", &"cou2", Vector3(0, 1.775, 0.93)],
		[&"machoire", &"tete", Vector3(0, 1.62, 1.0)], [&"paupieres", &"tete", Vector3(0, 1.672, 1.03)],
		[&"oreilleG", &"tete", Vector3(0.043, 1.8, 0.905)], [&"oreilleD", &"tete", Vector3(-0.043, 1.8, 0.905)],
		[&"queue1", &"bassin", Vector3(0, 1.29, -0.71)], [&"queue2", &"queue1", Vector3(0, 1.17, -0.8)], [&"queue3", &"queue2", Vector3(0, 0.98, -0.86)],
		[&"queue4", &"queue3", Vector3(0, 0.76, -0.885)], [&"queue5", &"queue4", Vector3(0, 0.55, -0.89)],
		[&"toupet1", &"tete", Vector3(0, 1.8, 0.945)], [&"toupet2", &"toupet1", Vector3(0, 1.725, 1.02)],
	]
	for i in CRINS:
		var c := _CRETE[i]
		var n := str(i + 1)
		o.append([StringName("crinA" + n), _PORTE_CRIN[i], Vector3(-0.02, c.x, c.y)])
		o.append([StringName("crinB" + n), StringName("crinA" + n), Vector3(-0.085, c.x - 0.12, c.y + 0.02)])
		o.append([StringName("crinC" + n), StringName("crinB" + n), Vector3(-0.11, c.x - 0.25, c.y + 0.035)])
	for i in 4:
		var n := MEMBRES[i]
		var x := (1.0 if i % 2 == 0 else -1.0) * (ECART_ANT if i < 2 else ECART_POST)
		if i < 2:
			o.append([StringName("epaule" + n), &"poitrail", Vector3(x, EPAULE.x, EPAULE.y)])
			_chaine(o, StringName("epaule" + n), n, x, ANT, ["haut", "milieu", "boulet", "sabot"])
		else:
			_chaine(o, &"bassin", n, x, POST, ["haut", "milieu", "canon", "boulet", "sabot"])
	# Os ajoutés en fin de plan pour garder les indices des membres.
	o.append([&"naseaux", &"tete", Vector3(0, 1.412, 1.217)])
	o.append([&"ventre", &"tronc", Vector3(0, 1.12, 0)])
	o.append([&"renes", &"tronc", Vector3(0, 1.655, 0.19)])
	return o


static func _chaine(o: Array, parent: StringName, n: StringName, x: float, points: Array[Vector2], noms: Array) -> void:
	for k in points.size():
		var nom := StringName(noms[k] + n)
		o.append([nom, parent, Vector3(x, points[k].x, points[k].y)])
		parent = nom


## Rang de chaque os dans le squelette, par son nom.
static func rangs() -> Dictionary[StringName, int]:
	var r: Dictionary[StringName, int] = {}
	for l: Array in plan():
		r[l[0]] = r.size()
	return r


static func squelette() -> Skeleton3D:
	var s := Skeleton3D.new()
	var places: Dictionary[StringName, Vector3] = {}
	for l: Array in plan():
		var i := s.add_bone(l[0])
		var p := place(l[2])
		places[l[0]] = p
		if l[1] != &"":
			s.set_bone_parent(i, s.find_bone(l[1]))
			p -= places[l[1]]
		s.set_bone_rest(i, Transform3D(Basis.IDENTITY, p))
	s.reset_bone_poses()
	return s


static func peau() -> Skin:
	var s := Skin.new()
	for l: Array in plan():
		s.add_named_bind(l[0], Transform3D(Basis.IDENTITY, -place(l[2])))
	return s
