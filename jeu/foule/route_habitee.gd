extends RefCounted
## Un marcheur qui vient de se ranger garde son bas-côté jusqu'au passage du cheval.
const Piste := preload("res://terre/outils/piste.gd")
const Etat := PassantFoule.Etat

class Rencontre:
	var lieu: RefCounted
	var distance: float
	var cote: float
	var sens: float
	var objet: StringName
	var p: PassantFoule
	var prochaine := 0.0
	var salue := false
	var laisser := 0.0

	func avancer(d: float, vue: Vector3) -> void:
		if _laisser_passer():
			return
		if salue and d < 45 and d > 3 and p.to_local(vue).z < 1:
			p.geste.jouer(&"bonjour", 1.1, 4, vue + Vector3.UP * 1.65)
			salue = false
		var reste := p.agent.target_position - p.position
		reste.y = 0.0
		if not (p.sans_but or p.etat == Etat.PAUSE or reste.length_squared() < 0.45):
			return
		var piste: Piste = lieu.piste
		var q := piste.projection(Vector2(p.position.x, p.position.z))
		var fin := clampf(q.x + sens*20, 1, piste.longueur-1)
		if absf(fin - q.x) < 3.0:
			sens *= -1
			fin = q.x + sens*20
		var but := piste.point(fin, cote)
		p.marcher_vers(Vector3(but.x, Monde.hauteur(but.x, but.y), but.y))

	func _laisser_passer() -> bool:
		var b := Monde.barq
		if p.s_ecarte():
			if b and p.position.distance_squared_to(b.position) < 225:
				laisser = 4.5
			return true
		if not b or laisser <= 0.0:
			return false
		var r := p.position-b.position
		if r.length_squared() > 225 or r.dot(-b.global_basis.z) < -2.0:
			laisser = 0.0
			return false
		laisser -= 0.1
		p.etat = Etat.PAUSE
		p.attente = 0.6
		p.sans_but = false
		p.poser(&"attendre")
		return true
