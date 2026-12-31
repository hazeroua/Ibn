extends RefCounted
## Les marches de Three.js se montaient d'un pas ; ici les corps glissent. Devant chaque marche basse, une petite pente
## invisible la fait passer sans à-coup, à pied comme à cheval.

const CASE := 4.0
const BAS := 0.04
const HAUT := 0.36
## Longueur de la pente pour un mètre de haut : une trentaine de degrés.
const LONGUEUR := 1.75

var _boites: Array = []
var _marches := {}
var _cases: Dictionary[Vector2i, PackedInt32Array] = {}


## Rend des listes de six points : l'arête du haut, celle du bas, et le dessous. `solides` : x, y, z, tailles, angle.
func calculer(solides: Array, sol: float, degres := {}) -> Array[PackedVector3Array]:
	_boites = solides
	_marches = degres
	_cases.clear()
	for i in solides.size():
		var s: Array = solides[i]
		var r := Vector2(s[3], s[5]).length() * 0.5
		for a in range(floori((s[0] - r) / CASE), floori((s[0] + r) / CASE) + 1):
			for b in range(floori((s[2] - r) / CASE), floori((s[2] + r) / CASE) + 1):
				var l: PackedInt32Array = _cases.get(Vector2i(a, b), PackedInt32Array())
				l.append(i)
				_cases[Vector2i(a, b)] = l
	var rampes: Array[PackedVector3Array] = []
	for i in solides.size():
		if degres.has(str(i)):
			continue
		var s: Array = solides[i]
		if minf(s[3], s[5]) < 0.12:
			continue
		var dessus: float = float(s[1]) + float(s[4])
		var t := Transform3D(Basis(Vector3.UP, s[6]), Vector3(s[0], dessus, s[2]))
		for cote in 4:
			var long: float = s[3] if cote < 2 else s[5]
			var loin: float = (s[5] if cote < 2 else s[3]) * 0.5
			var dehors := t.basis * (Vector3(0, 0, 1 - 2 * cote) if cote < 2 else Vector3(1 - 2 * (cote - 2), 0, 0))
			var bord := t.basis * (Vector3(1, 0, 0) if cote < 2 else Vector3(0, 0, 1))
			var milieu := t.origin + dehors * loin
			# Le long du côté, tous les deux mètres au plus : un mur peut n'en cacher qu'une partie.
			var parts := maxi(1, ceili(long / 2.0))
			for k in parts:
				var m := milieu + bord * ((k + 0.5) / parts - 0.5) * long
				var bas := _hauteur(m + dehors * 0.12, dessus, sol)
				var h := dessus - bas
				if h < BAS or h > HAUT:
					continue
				# Un escalier : la pente continue jusqu'au sol, sinon chaque marche en porte un bout suspendu.
				for tour in 3:
					var plus := _hauteur(m + dehors * h * LONGUEUR, dessus, sol)
					if plus == INF or bas - plus < 0.02 or bas - plus > HAUT:
						break
					bas = plus
					h = dessus - bas
				var demi := bord * long * 0.5 / parts
				var pied := m + dehors * h * LONGUEUR
				var a := PackedVector3Array([m - demi, m + demi])
				for q: Vector3 in [pied - demi, pied + demi, m - demi, m + demi]:
					a.append(Vector3(q.x, bas - 0.02, q.z))
				rampes.append(a)
	return rampes


## Plus haut dessus sous ce point, sans compter ce qui dépasse la marche. INF : un mur est là.
func _hauteur(p: Vector3, dessus: float, sol: float) -> float:
	var h := sol
	for i in _cases.get(Vector2i(floori(p.x / CASE), floori(p.z / CASE)), PackedInt32Array()):
		var s: Array = _boites[i]
		var q := Vector2(p.x - s[0], p.z - s[2]).rotated(float(s[6]))
		if absf(q.x) > s[3] * 0.5 or absf(q.y) > s[5] * 0.5:
			continue
		var t: float = float(s[1]) + float(s[4])
		if t > dessus - 0.01:
			if float(s[1]) < dessus + 1.6:
				return INF
			continue
		# Un palier ne doit pas engendrer de pente transversale sur une volée.
		if _marches.has(str(i)) and dessus-t <= HAUT:
			return INF
		h = maxf(h, t)
	return h
