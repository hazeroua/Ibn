extends RefCounted
## Abscisse curviligne en mètres, déport positif à gauche en allant vers l'ouest.
const REGION := preload("res://terre/donnees/lieux_ifriqiya.tres")
const Region := preload("res://terre/region.gd")
var lieu: Region
var axe := Curve2D.new()
var points := PackedVector2Array()
var longueur := 0.0
var rayon := INF
var centre: Vector2
var _index: Dictionary[Vector2i, PackedInt32Array] = {}
const PAS := 3.0
const CASE := 32.0


func _init(donnees := REGION) -> void:
	lieu = donnees
	centre = Vector2(lieu.origine) + lieu.centre
	var c := lieu.courbes
	axe.bake_interval = 0.4
	for k in range(0, c.size(), 4):
		axe.add_point(Vector2(lieu.origine) + c[k], c[k-2] - c[k] if k else Vector2.ZERO, c[k+1] - c[k])
		for j in 201:
			var t := j / 200.0
			var v := c[k].bezier_derivative(c[k+1], c[k+2], c[k+3], t)
			var a := 6.0 * (c[k+2] - 2*c[k+1] + c[k]).lerp(c[k+3] - 2*c[k+2] + c[k+1], t)
			rayon = minf(rayon, pow(v.length(), 3) / maxf(0.000001, absf(v.cross(a))))
	axe.add_point(Vector2(lieu.origine) + c[-1], c[-2] - c[-1])
	longueur = axe.get_baked_length()
	for i in ceili(longueur / PAS) + 1:
		var p := axe.sample_baked(i * PAS)
		points.append(p)
		var case_p := Vector2i((p / CASE).floor())
		for j in range(-3, 4):
			for k in range(-3, 4):
				var case_q := case_p + Vector2i(k, j)
				if not _index.has(case_q):
					_index[case_q] = PackedInt32Array()
				_index[case_q].append(i)


func tangente(s: float) -> Vector2:
	return axe.sample_baked(s-0.8).direction_to(axe.sample_baked(s+0.8))


func point(s: float, ecart := 0.0) -> Vector2:
	return axe.sample_baked(s) + tangente(s).orthogonal() * ecart


func largeur(s: float) -> float:
	var demi := 3.0 + 0.28 * sin(s * 0.039) + 0.17 * cos(s * 0.103)
	return lerpf(lieu.seuil.x,demi,smoothstep(lieu.seuil.y,lieu.seuil.z,s))


func projection(p: Vector2) -> Vector2:
	var cle := Vector2i((p / CASE).floor())
	if not _index.has(cle):
		return Vector2(0, INF)
	var d := INF
	var k := 0
	for i in _index[cle]:
		var e := p.distance_squared_to(points[i])
		if e < d:
			d = e
			k = i
	var s := 0.0
	d = INF
	for i in range(maxi(0, k-1), mini(k+1, points.size()-1)):
		var ab := points[i+1] - points[i]
		var f := clampf((p - points[i]).dot(ab) / ab.length_squared(), 0, 1)
		var v := p - points[i] - f * ab
		if v.length_squared() < d*d:
			d = v.length() * (-1.0 if ab.cross(v) > 0 else 1.0)
			s = lerpf(i * PAS, minf(longueur, (i+1)*PAS), f)
	return Vector2(s, d)


func dedans(p: Vector2, q: Vector2) -> bool:
	return p.distance_to(centre) < lieu.replat + 22 or (q.x > 0 and absf(q.y) < emprise(q.x))


func emprise(s: float) -> float:
	return lerpf(lieu.raccord.x, lieu.emprise, smoothstep(lieu.raccord.y, lieu.raccord.z, s))
