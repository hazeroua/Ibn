extends RefCounted
## La part de jour provenant de la cour se resserre sur chaque porte.
## La mesure de l'œil, elle, est commune aux pierres et aux personnes.
const Lieu := preload("res://lumiere/lieu_lumiere.gd")
const SURFACES: Array[StringName] = [&"mosquee", &"mosquee_uv", &"mosquee_piece"]
var volume := AABB()
var _portes := Vector4.ZERO
var _entree := 0.0
var poids := 0.0
var _supports: Array[ShaderMaterial] = []


func preparer(plan: Lieu) -> void:
	var origine: Vector3 = Monde.LIEUX[plan.cle]
	volume = plan.salle
	volume.position += Vector3(origine.x, Monde.SOL_TUNIS, origine.y)
	var pas := (volume.size.x - plan.largeur_axiale) / (plan.nefs - 1)
	_portes = Vector4(volume.get_center().x, volume.position.z, plan.largeur_axiale * 0.5, pas)


func suivre(p: Vector3, delta: float) -> void:
	# La galerie et le toit gardent le rendu extérieur. Au retour, le fondu
	# spatial rejoint exactement zéro à la porte, même au pas de course.
	var part := 0.0
	if volume.has_point(p):
		# La seule traversée se fait depuis la cour. On peut longer le
		# mur de prière sans perdre la couleur des lampes.
		part = smoothstep(0.0, 1.65, p.z - volume.position.z)
	_entree = lerpf(_entree, part, 1.0 - exp(-delta * 2.4)) if delta > 0.0 and part > 0.0 else part
	var k := minf(_entree, part)
	if absf(k - part) < 0.001:
		k = part
	if k == poids:
		return
	poids = k
	if _supports.is_empty():
		for nom in SURFACES:
			if Ambiance._matieres.has(nom):
				var m := Ambiance.matiere(nom)
				m.set_shader_parameter(&"nef_portes", _portes)
				m.set_shader_parameter(&"nef_taille", volume.size)
				_supports.append(m)
	for m in _supports:
		m.set_shader_parameter(&"nef_adaptation", k)


func exposer(mesure: float, jour: Jour) -> float:
	if poids == 0.0:
		return mesure
	# Les rayons voient surtout de la chaux, même en plein rang. Laisser
	# l'œil s'ouvrir pour les tons moyens sans blanchir le fond de la salle.
	var cible := lerpf(2.78, 3.25, jour.nuit)
	return lerpf(mesure, cible * pow(mesure / cible, 0.28), poids)


## À l'abri, les lampes remplacent le retour bleu du ciel sur les corps.
## Le volume des feux garde la direction et la distance de chaque flamme.
func retour(ciel: Color, nuit: float) -> Color:
	if poids == 0.0 or nuit == 0.0:
		return ciel
	var huile := Color(1.0, 0.64, 0.38) * minf(0.14, 1.28 * ciel.get_luminance())
	return ciel.lerp(huile, poids * nuit)
