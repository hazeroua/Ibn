extends RefCounted
## Les deux rives d'une rue. Une case de l'index ne connaît que les tronçons
## qui la traversent. Les places ouvertes gardent leurs propres rendez-vous.
const Plan := preload("res://ville/outils/plan_tunis.gd")
const CASE := 8.0
const RAYON := 0.27
const BORD := 1.5 * 0.5 + RAYON
var _index := {}

class Rue:
	var debut: Vector3
	var axe: Vector3
	var travers: Vector3
	var longueur: float
	var largeur: float

	func _init(a: Vector3, b: Vector3, l: float) -> void:
		debut = a
		longueur = a.distance_to(b)
		axe = (b - a) / longueur
		travers = Vector3(-axe.z, 0, axe.x)
		largeur = l

	func ecart(q: Vector3) -> float:
		return (q - debut).dot(travers)

	func rive(q: Vector3, sens: float) -> Vector3:
		var retrait := clampf(largeur * 0.5 - 0.46, BORD + 0.04, 1.46)
		return q + travers * (sens * retrait - ecart(q))


func _init() -> void:
	for rue in Plan.RUES:
		var points: Array = rue[2]
		for i in range(2, points.size(), 2):
			var a := Vector3(points[i-2], Plan.SOL, points[i-1])
			var b := Vector3(points[i], Plan.SOL, points[i+1])
			# Au débouché du marché, les étals reculent de chaque côté.
			if b == Vector3(52, Plan.SOL, 0):
				var porte := a.lerp(b, 0.5)
				_inscrire(Rue.new(a, porte, rue[0]))
				_inscrire(Rue.new(porte, b, 7.0))
			else:
				_inscrire(Rue.new(a, b, rue[0]))
	_inscrire(Rue.new(Vector3(30,12,24), Vector3(30,12,86), 6.0))


func _case(q: Vector3) -> Vector2i:
	return Vector2i(floori(q.x / CASE), floori(q.z / CASE))


func _inscrire(r: Rue) -> void:
	var fin := r.debut + r.axe * r.longueur
	var bas := _case(r.debut.min(fin) - Vector3.ONE * 3)
	var haut := _case(r.debut.max(fin) + Vector3.ONE * 3)
	for x in range(bas.x, haut.x + 1):
		for z in range(bas.y, haut.y + 1):
			var cle := Vector2i(x, z)
			if not _index.has(cle):
				_index[cle] = []
			_index[cle].append(r)


func ici(q: Vector3) -> Rue:
	var cle := _case(q)
	if not _index.has(cle) or Plan.PLACE.has_point(Vector2(q.x, q.z)):
		return null
	var proche: Rue
	var distance := INF
	for r: Rue in _index[cle]:
		var u := clampf((q - r.debut).dot(r.axe), 0, r.longueur)
		var d := q.distance_squared_to(r.debut + u * r.axe)
		if d < distance and d < 0.25 * r.largeur * r.largeur:
			proche = r
			distance = d
	return proche


## Une paire dans le sens de la rue, même si le repère du décor est de biais.
## Pour les assises du décor on conserve le siège et on déplace son visiteur.
func aligner(pl: PlaceFoule) -> void:
	var r := ici(pl.centre)
	if not r or pl.vendeur or pl.spectateur:
		return
	var sens := 1.0 if r.ecart(pl.centre) >= 0 else -1.0
	var fixe := pl.repere != null and pl.assis[0]
	if r.largeur >= 6.0:
		for i in pl.postes.size():
			if not (fixe and i == 0):
				var marge := BORD + 0.09 - r.ecart(pl.postes[i]) * sens
				pl.postes[i] += r.travers * sens * maxf(marge, 0)
		pl.centre = Vector3.ZERO
		for q in pl.postes:
			pl.centre += q / pl.postes.size()
		for i in pl.postes.size():
			if not (fixe and i == 0):
				pl.caps[i] = PlaceFoule._vers(pl.postes[i], pl.centre)
		return
	if fixe:
		sens = 1.0 if r.ecart(pl.postes[0]) >= 0 else -1.0
		var avant := 1.0 if r.axe.dot(pl.postes[1] - pl.postes[0]) >= 0 else -1.0
		pl.postes[1] = r.rive(pl.postes[0] + r.axe * avant, sens)
		pl.centre = pl.postes[0].lerp(pl.postes[1], 0.5)
		pl.caps[1] = PlaceFoule._vers(pl.postes[1], pl.centre)
		return
	if pl.postes.size() > 2 and r.largeur < 5.5:
		pl.postes.resize(2)
		pl.caps.resize(2)
		pl.assis.resize(2)
	pl.centre = r.rive(pl.centre, sens)
	for k in pl.postes.size():
		var avant := 1.12 * (k - (pl.postes.size() - 1) * 0.5)
		var q := pl.centre + r.axe * avant + r.travers * sens * (0.09 if k == 0 else -0.07)
		if pl.postes.size() == 3 and k == 1:
			q -= r.travers * sens * 0.25
		pl.postes[k] = q
		pl.caps[k] = PlaceFoule._vers(q, pl.centre)


## Partager la capacité entre voisins permanents, groupes et marcheurs.
func disponible(f: Foule, q: Vector3, nombre: int, groupe: PlaceFoule = null) -> bool:
	var r := ici(q)
	if not r:
		return true
	var limite := floori((r.largeur - 1.5) / (0.54 if r.largeur >= 6.0 else 1.2))
	if nombre > limite:
		return false
	for g in f.gens:
		if g.etat == PassantFoule.Etat.RESERVE or (groupe and g.place == groupe):
			continue
		var d := g.global_position - q
		if absf(d.dot(r.axe)) < 3.2 and absf(d.dot(r.travers)) < r.largeur and absf(d.y) < 1.5:
			nombre += 1
			if nombre > limite:
				return false
	return true


## Anticiper le bord dès l'approche. On garde le côté du passant, même
## lorsque la caméra tourne ou qu'un voisin le repousse vers le milieu.
func longer(q: Vector3, v: Vector3, cote: float) -> Vector3:
	var r := ici(q)
	if not r:
		return v
	var e := r.ecart(q)
	var sens := signf(e) if absf(e) > 0.025 else cote
	var dehors := r.travers * sens
	var limite := clampf((absf(e) - BORD - 0.10) * 4.0, -1.45, 1.7)
	var manque := -limite - v.dot(dehors)
	return v + dehors * maxf(0, manque)
