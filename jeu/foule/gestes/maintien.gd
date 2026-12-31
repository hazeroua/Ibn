extends RefCounted
## Paires de poignets dans le repère du thorax, à droite puis en miroir.
## Le premier bras reste occupé. L'autre ponctue ou accompagne le pas.
enum { LIBRE, SOUPLE, BAS, FLANC, REPLI, HANCHE, CEINTURE, REVERS, PAN, POCHE, DOS, HAUT,
	CROISE, DESSOUS, MANCHE, CREUX, LOMBAIRES, POIGNET, JOINT, DESSUS, PORTE, APPUI }
const POINTS := [
	Vector3(.29,-.315,.025), Vector3(.28,-.291,-.113), Vector3(.216,-.227,-.212),
	Vector3(.275,-.213,.066), Vector3(.218,-.122,-.246),
	Vector3(.248,-.115,.013), Vector3(.114,-.115,-.21), Vector3(.133,.083,-.203),
	Vector3(.179,-.043,-.19), Vector3(.234,-.025,-.103), Vector3(.139,-.161,.201),
	Vector3(.227,.046,-.147), Vector3(-.073,-.005,-.236), Vector3(-.045,-.104,-.219),
	Vector3(.051,.008,-.25), Vector3(.064,-.075,-.228), Vector3(.078,-.162,.223),
	Vector3(.079,-.235,.209), Vector3(.074,-.193,-.231), Vector3(.068,-.113,-.233),
	Vector3(.139,-.013,-.308), Vector3(.127,-.12,-.33)
]
# Direction des doigts et rotation de la paume autour de cette direction.
const DOIGTS := [
	Vector3(.04,-1,-.12), Vector3(-.09,-1,-.32), Vector3(-.52,-.84,-.13),
	Vector3(-.15,-1,-.11), Vector3(-.64,-.51,-.47),
	Vector3(-.21,-.37,-.91), Vector3(-.93,-.33,.01), Vector3(-.59,.77,0),
	Vector3(-.91,.37,-.09), Vector3(-.57,-.72,-.34), Vector3(-.86,-.51,.1),
	Vector3(-.36,.71,-.58), Vector3(-.99,.1,.21), Vector3(-.99,.15,.13),
	Vector3(-1,-.23,-.03), Vector3(-1,.11,0), Vector3(-1,-.18,0),
	Vector3(-.93,.36,0), Vector3(-.94,.26,0), Vector3(-.92,-.42,-.19),
	Vector3(-.9,.35,0), Vector3(-1,.1,-.06)
]
const TOURS := [-.3,.58,-.35,-.65,.31,.05,-.91,-.68,-1.15,.22,1.3,-.17,-1.12,-.74,-.91,-1.02,1.24,1.08,-1.41,-.82,.26,.0]
const PAIRES := [Vector2i(CROISE,DESSOUS),Vector2i(MANCHE,CREUX),Vector2i(LOMBAIRES,POIGNET),Vector2i(JOINT,DESSUS)]
const OBJETS := [&"panier", &"baton", &"livre", &"chapelet", &"sacoche"]
const MOTS := [&"compte", &"montre", &"refuse", &"coeur", &"offre"]
var cote := 1
var fixe := 0
var libre := 0
var objet := &""
var prise := Vector3.ZERO
var mot := &""
var autre := &""
var frequence := 0.0
var lenteur := 1.0
var ampleur := 1.0
var epaule := 0.0
var poignet := 0.0
var pli := 0.0

func tirer(p: PassantFoule) -> void:
	var r := RandomNumberGenerator.new()
	r.seed = hash(Vector2i(p.numero, 539))
	# Sans remise parmi les combinaisons compatibles. Les personnes susceptibles
	# de rejoindre le rang doivent toujours pouvoir libérer les deux mains.
	var f := p.get_parent() as Foule
	var debut := r.randi_range(0, 109)
	if not p.homme and not p.enfant and p.metier == &"" and r.randf() < .52:
		debut = r.randi_range(98,109)
	for i in 110:
		var n := (debut + i * 37) % 110
		cote = 1 if n % 2 else -1
		@warning_ignore("integer_division")
		n /= 2
		if n < 35:
			@warning_ignore("integer_division")
			fixe = HANCHE + n / 5
			libre = n % 5
		elif n < 39:
			var paire: Vector2i = PAIRES[n - 35]
			fixe = paire.x
			libre = paire.y
		elif n < 49:
			fixe = n % 5
			libre = (fixe + (1 if n < 44 else 2)) % 5
		else:
			if p.homme or p.enfant or p.metier != &"":
				continue
			fixe = PORTE
			libre = APPUI if n == 54 else (n % 5)
		if not f or _disponible(f):
			break
	if fixe == PORTE:
		# Donner un exemplaire de chaque accessoire avant de doubler un rôle.
		var occupes := 0
		if f:
			for g in f.gens:
				if g.geste.style.fixe == PORTE:
					occupes |= 1 << g.geste.style.libre
		for k in 6:
			var rang := (libre+k)%6
			var choix := APPUI if rang == 5 else rang
			if not (occupes & (1 << choix)):
				libre = choix
				break
		objet = &"enfant" if libre == APPUI else OBJETS[libre]
	if p.metier != &"":
		var case_etal := (p.numero*5) % 9
		@warning_ignore("integer_division")
		prise = Vector3(.15+.083*(case_etal%3),-.153+.083*(case_etal/3),-.333)
	mot = MOTS[r.randi() % MOTS.size()]
	autre = MOTS[(MOTS.find(mot) + r.randi_range(1,4)) % MOTS.size()]
	frequence = r.randf_range(.62,.95) if r.randf() < .18 else r.randf_range(.12,.38)
	lenteur = r.randf_range(.96,1.42)
	ampleur = r.randf_range(.47,1.04)
	epaule = r.randf_range(-.12,.13)
	poignet = r.randf_range(-.072,.072)
	pli = r.randf_range(.1,.57)

func _disponible(f: Foule) -> bool:
	for g in f.gens:
		var m = g.geste.style
		if m.cote == cote and m.fixe == fixe and m.libre == libre:
			return false
	return true

func dire(suggestion: StringName, precedent: StringName, parle: bool) -> StringName:
	if suggestion == &"aider" or suggestion == &"charger":
		return suggestion
	if randf() > frequence * (1.0 if parle else .48):
		return &""
	if not parle or randf() < .28:
		return suggestion
	return autre if precedent == mot else mot
