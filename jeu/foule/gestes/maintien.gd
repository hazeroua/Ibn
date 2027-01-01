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
	longueur = p.corps.longueur
	p.corps.pas_robe = p.corps.get_meta(&"tenue", &"") in [&"robe",&"haik",&"foulard"]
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
	p.corps.rythme = clampf(p.corps.rythme*r.randf_range(.89,1.11),.9,1.1)

func dire(suggestion: StringName, precedent: StringName, parle: bool) -> StringName:
	if suggestion == &"aider" or suggestion == &"charger":
		return suggestion
	if randf() > frequence * (1.0 if parle else .48):
		return &""
	if not parle or randf() < .28:
		return suggestion
	return autre if precedent == mot else mot

# Inclinaison et transfert du poids. Le balancement vient des prises.
enum Demarche { PRESSE, FLANEUR, ANCIEN, CHARGE, ENFANT, DIGNE }
const PAS := [
	Vector4(.012,1.10,0.,.92), Vector4(0.,1.,.0,1.04),
	Vector4(.039,.76,0.,1.05), Vector4(.047,.61,0.,1.09),
	Vector4(.006,1.14,0.,1.04), Vector4(-.012,.81,0.,.92)]
const FOULEE := [1.09,.97,.84,.91,.94,1.02]
const VITESSE := [1.15,.88,.79,.87,1.10,.96]
var demarche := 1
var longueur := 1.

func choisir(p: PassantFoule,charge: StringName, impose := -1) -> void:
	if impose>=0:
		demarche = impose
	elif p.enfant:
		demarche = Demarche.ENFANT
	elif p.profil==&"ancien" or charge==&"baton":
		demarche = Demarche.ANCIEN
	elif charge!=&"":
		demarche = Demarche.CHARGE
	elif p.profil==&"lettre" or p.profil==&"marchand":
		demarche = Demarche.DIGNE
	elif p.allure>1.31 or p.profil==&"apprenti":
		demarche = Demarche.PRESSE
	else:
		demarche = Demarche.FLANEUR
	p.corps.longueur = longueur*float(FOULEE[demarche])
	var allure: Vector4=PAS[demarche]
	allure.z=0. # Balancement déjà présent dans les pistes transférées.
	p.corps._souplesse.allure=allure
