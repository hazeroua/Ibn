class_name PlaceFoule
extends RefCounted
## Une place à occuper : un étal et son vendeur, ou un endroit où l'on bavarde à deux ou trois.

var repere: Node3D
var vendeur := false
var metier := &""
var centre := Vector3.ZERO
var postes: Array[Vector3] = []
var caps: Array[float] = []
var assis: Array[bool] = []
var gens: Array[PassantFoule] = []
var distance := INF
## Aucune place saine ici : on n'y revient pas.
var refusee := false

var _parleur := 0
var _tic := 0.0


static func etal(n: Node3D) -> PlaceFoule:
	var p := PlaceFoule.new()
	p.repere = n
	p.vendeur = true
	p.metier = StringName(str(n.get_meta(&"metier", "")))
	p.centre = n.global_position
	p.postes.append(p.centre)
	p.caps.append(n.global_rotation.y)
	p.assis.append(false)
	return p


## Deux ou trois personnes tournées l'une vers l'autre, jamais en ligne ni à égale distance.
static func groupe(n: Node3D, r: RandomNumberGenerator) -> PlaceFoule:
	var p := PlaceFoule.new()
	p.repere = n
	var devant := -n.global_basis.z
	if n.get_meta(&"assise", false):
		var a := n.global_position
		var b := a + devant.rotated(Vector3.UP, r.randf_range(-0.45, 0.45)) * r.randf_range(1.0, 1.25)
		p.centre = (a + b) * 0.5
		p._ajouter(a, n.global_rotation.y, true)
		p._ajouter(b, _vers(b, a), false)
		return p
	p.centre = n.global_position + devant * 0.35
	var combien := 2 if r.randf() < 0.6 else 3
	var depart := r.randf() * TAU
	for i in combien:
		var angle := depart + TAU * i / combien + r.randf_range(-0.38, 0.38)
		var q := p.centre + Vector3(sin(angle), 0.0, cos(angle)) * r.randf_range(0.5, 0.72)
		p._ajouter(q, _vers(q, p.centre) + r.randf_range(-0.22, 0.22), false)
	return p


static func _vers(de: Vector3, a: Vector3) -> float:
	return atan2(de.x - a.x, de.z - a.z)


func _ajouter(p: Vector3, angle: float, est_assis: bool) -> void:
	postes.append(p)
	caps.append(angle)
	assis.append(est_assis)


func quitter(p: PassantFoule) -> void:
	gens.erase(p)


## La conversation passe de l'un à l'autre ; celui qui parle regarde quelqu'un, les autres le regardent.
func converser(delta: float) -> void:
	_tic -= delta
	if gens.size() < 2 or _tic > 0.0:
		return
	_tic = randf_range(2.5, 7.0)
	_parleur = (_parleur + randi_range(1, gens.size() - 1)) % gens.size()
	var parle := gens[_parleur]
	for g in gens:
		if g.s_ecarte():
			continue
		if not g.assis:
			g.poser(&"parler" if g == parle else &"ecouter")
		if g.distrait():
			var autre := gens[(_parleur + 1) % gens.size()] if g == parle else parle
			g.voir(autre.tete(), 0.0)
