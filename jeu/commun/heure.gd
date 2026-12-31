extends Node
## L'heure du jeu, seule source pour le soleil, les lampes, la foule et l'appel à la prière.

signal heure_ronde(h: int)
## nom : &"fajr", &"dhuhr", &"asr", &"maghrib" ou &"isha".
signal priere(nom: StringName)

const LEVER := 6.0
const COUCHER := 18.7
const PRIERES: Dictionary[StringName, float] = {
	&"fajr": 5.2, &"dhuhr": 12.6, &"asr": 15.8, &"maghrib": 18.75, &"isha": 20.1,
}

## Durée d'une journée entière, en secondes.
var duree_jour := 3600.0
var heure := 9.0
var jour := 1


func _process(delta: float) -> void:
	var avant := heure
	heure += delta * 24.0 / duree_jour
	for nom: StringName in PRIERES:
		if avant < PRIERES[nom] and heure >= PRIERES[nom]:
			priere.emit(nom)
	if int(avant) != int(heure):
		heure_ronde.emit(int(heure) % 24)
	if heure >= 24.0:
		heure -= 24.0
		jour += 1


func regler(h: float) -> void:
	heure = fposmod(h, 24.0)


func est_nuit() -> bool:
	return heure < LEVER or heure > COUCHER


## Vecteur unité du sol vers le soleil : lever à l'est (+X), midi au sud (+Z), 62 degrés au plus haut.
func direction_soleil() -> Vector3:
	# Un demi-tour le jour, l'autre la nuit : aucun saut à minuit.
	var depuis := fposmod(heure - LEVER, 24.0)
	var clair := COUCHER - LEVER
	var a := depuis / clair * PI if depuis < clair else PI + (depuis - clair) / (24.0 - clair) * PI
	var plan := Vector3(0.0, sin(deg_to_rad(62.0)), cos(deg_to_rad(62.0)))
	return (Vector3.RIGHT * cos(a) + plan * sin(a)).normalized()
