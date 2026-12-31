extends RefCounted
## La variété porte sur l'intention et la dynamique, jamais sur une pose bloquée.
const OBJETS := [&"panier",&"baton",&"livre",&"chapelet",&"sacoche",&"enfant"]
const MOTS := [&"compte", &"montre", &"refuse", &"coeur", &"offre"]
var cote := 1
var objet := &""
var mot := &""
var autre := &""
var frequence := 0.0
var lenteur := 1.0
var ampleur := 1.0

func tirer(p: PassantFoule) -> void:
	var r := RandomNumberGenerator.new()
	r.seed = hash(Vector2i(p.numero, 539))
	cote = 1 if r.randi()%2 else -1
	if not p.homme and not p.enfant and p.metier==&"" and r.randf()<.52:
		var f := p.get_parent() as Foule
		var occupes := 0
		if f:
			for g in f.gens:
				var i := OBJETS.find(g.geste.style.objet)
				if i>=0:
					occupes |= 1<<i
		var premier := r.randi_range(0,5)
		for k in 6:
			var rang := (premier+k)%6
			objet = OBJETS[rang]
			if not (occupes & (1<<rang)):
				break
	mot = MOTS[r.randi() % MOTS.size()]
	autre = MOTS[(MOTS.find(mot) + r.randi_range(1,4)) % MOTS.size()]
	frequence = r.randf_range(.44,.61) if r.randf() < .18 else r.randf_range(.12,.38)
	lenteur = r.randf_range(.96,1.42)
	ampleur = r.randf_range(.47,1.04)
	p.corps._souplesse.appui_prefere = r.randf_range(-.72,.72)
	p.corps.rythme *= r.randf_range(.89,1.11)

func dire(suggestion: StringName, precedent: StringName, parle: bool) -> StringName:
	if suggestion == &"aider" or suggestion == &"charger":
		return suggestion
	if randf() > frequence * (1.0 if parle else .48):
		return &""
	if not parle or randf() < .28:
		return suggestion
	return autre if precedent == mot else mot
