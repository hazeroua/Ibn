extends Node3D
## node outils/godot.mjs lancer res://foule/outils/essai_places.tscn 90
const Appuis := preload("res://foule/appuis.gd")
const Defaut := Appuis.Defaut
const Donnees := preload("res://foule/preparation.gd")
const Hameaux := preload("res://foule/hameaux.gd")
var _atelier := preload("res://foule/outils/atelier_places.gd").new()
var _f: Foule
var _avant := false
var _m: Appuis
var _comptes := [PackedInt32Array([0,0,0,0,0]), PackedInt32Array([0,0,0,0,0])]
var _groupes := Vector2i.ZERO
var _postes := Vector2i.ZERO
var _bancs := 0
var _nattes := 0
var _villages := 0
var _brut := 0
var _banc_village := 0

var _motifs := PackedStringArray()

func _exiger(ok: bool, raison: String) -> void:
	if not ok:
		_motifs.append(raison)

func _ready() -> void:
	seed(1347)
	Heure.set_process(false)
	Heure.regler(11)
	var jeu := preload("res://principal/principal.tscn").instantiate()
	add_child(jeu)
	await Monde.pret
	_f = jeu.get_node("Foule")
	while not _f._pret:
		await get_tree().physics_frame
	var ouverture := _f.ouverture.bilan(_f)
	var actuelles := _controler(jeu, _f)
	var total := Vector2i.ZERO
	for i in 2:
		var c: PackedInt32Array = _comptes[i]
		for n in c:
			total[i] += n
		print("Avant" if i == 0 else "Après", " : ", total[i], " postes dont ", _postes[i], " fixes en ", _groupes[i],
			" places. Meuble / objet / vide / sans siège ", c.slice(1), " soit ", total[i]-c[0])
	print("Bancs ", _bancs, ", nattes ", _nattes, ", repères assise ", _brut, ", villages ", _villages)
	if not ouverture:
		var o := _f.ouverture
		_exiger(o.pic<=4000,"pic d’ouverture %d µs > 4000 µs (%s)" % [o.pic,o.etape_pic])
		_exiger(o.total<2000000,"ouverture %d µs ≥ 2000000 µs" % o.total)
		_exiger(_f.gens.any(func(p: PassantFoule) -> bool: return p.visible),"aucun passant à l’ouverture")
	_exiger(_villages>0 and _villages==_f.hameaux.lieux.size(),"villages vérifiés %d sur %d" % [_villages,_f.hameaux.lieux.size()])
	_exiger(_brut>0,"aucun repère d’assise")
	_exiger(_bancs>_banc_village,"aucun banc en ville")
	_exiger(_banc_village>0,"aucun banc au village")
	_exiger(_nattes>0,"aucune natte")
	for i in range(1,5):
		_exiger(_comptes[1][i]==0,"%s × %d" % [Defaut.keys()[i],_comptes[1][i]])
	for paire in [["postes",total],["places",_groupes],["fixes",_postes]]:
		var n: Vector2i = paire[1]
		_exiger(n.y>=n.x*.9,"%s %d sur %d, moins de 90 %%" % [paire[0],n.y,n.x])
	var voile := preload("res://foule/outils/voile.gd").verifier(_f.get_parent(),_motifs)
	var bon := ouverture and actuelles and voile and _motifs.is_empty()
	print("VERDICT places ", "OK" if bon else "ÉCHEC — "+", ".join(_motifs))
	get_tree().quit(0 if bon else 1)

func _conforme(cle: StringName, actuelle: String) -> bool:
	var d := Donnees.lire(cle)
	if d and d.empreinte == actuelle:
		print("Empreinte conforme pour ",cle)
		return true
	_motifs.append(("empreinte périmée pour " if d else "places absentes pour ")+str(cle))
	push_error("Décor ou repères modifiés pour %s. Relancer %s" % [cle,Donnees.COMMANDE])
	return false

func _controler(jeu: Node, reel: Foule) -> bool:
	var source := preload("res://foule/outils/description.gd").new()
	jeu.add_child(source)
	var bon := _conforme(Donnees.VILLE,_atelier.empreinte(source))
	var m := _atelier.sonder(source)
	_relever(source,m,true)
	_relever(reel,m,false)
	for l in source.hameaux.lieux:
		source.hameaux.lieu = l
		source.hameaux.decrire()
		bon = _conforme(l.donnee.geographie.cle,_atelier.empreinte(source,l)) and bon
		m = _atelier.sonder(source,l)
		_relever(source,m,true,l)
		for autre in reel.hameaux.lieux:
			if autre.donnee.geographie.cle == l.donnee.geographie.cle:
				_relever(reel,m,false,autre)
	_f = reel
	source.free()
	return bon

func _relever(f: Foule, m: Appuis, avant: bool, l: Hameaux.Lieu = null) -> void:
	_f = f
	_m = m
	_avant = avant
	var debut := _postes[int(not avant)]
	if m.village:
		_villages += int(not avant)
		for p in l.postes:
			_groupe(p.place)
			_points(p.chemin)
		_points(l.seuils)
	else:
		for pl in _f.places:
			_groupe(pl)
		for pl in _f._quartiers.foyers:
			_groupe(pl)
		_points(_f.attention.abris)
		_points(_f.attention.bassin)
		_points(_f._buts)
		for p in _f._buts:
			var r := _f.rues.ici(p)
			if avant:
				_debout(r.rive(p, 1.0 if r.ecart(p) >= 0 else -1.0) if r else p)
			elif _f._circulation.departs[p].is_finite():
				_debout(_f._circulation.departs[p])
	print("Village" if m.village else "Ville", " avant " if avant else " après ", _postes[int(not avant)]-debut,
		" fixes, défauts cumulés ", _comptes[int(not avant)].slice(1), ", cases de marchandises ", m.marchandises._cases.size())
	_m = null

func _points(points: Variant) -> void:
	for q: Vector3 in points:
		_debout(q)

func _groupe(pl: PlaceFoule) -> void:
	var j := int(not _avant)
	_groupes[j] += 1
	_postes[j] += pl.postes.size()
	for i in pl.postes.size():
		var p := pl.postes[i]
		if pl.assis[i] and not pl.vendeur and not pl.au_sol:
			if _avant and pl.repere and pl.repere.get_meta(&"assise", false):
				_brut += 1
			var sain := _m.siege(p, pl.caps[i], not _avant)
			if not _avant and sain:
				_bancs += 1
				_banc_village += int(_m.village)
				print("Banc ", p, " cap ", pl.caps[i], " village ", _m.village)
			_compter(Defaut.SAIN if sain else Defaut.SANS_SIEGE, p)
		else:
			if not _avant and pl.assis[i] and pl.vendeur:
				_nattes += 1
			_debout(p)

func _debout(p: Vector3) -> void:
	# Autrefois le premier impact du rayon devenait l'origine du passant.
	var q := _f._au_sol(p) if _avant else p
	_compter(_m.sonder(q, true) if q.is_finite() else Defaut.VIDE, p)

func _compter(code: int, p: Vector3) -> void:
	_comptes[int(not _avant)][code] += 1
	if code and (not _avant or "--detail" in OS.get_cmdline_user_args()):
		print("Défaut ",code," en ",p)
