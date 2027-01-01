extends Node3D
## Les temps de parole viennent des scènes du récit. Une touche avance
## au plan ou à la phrase suivante, y compris au milieu du silence.
const Colonne := preload("res://recit/colonne.gd")
const Escorte := preload("res://recit/escorte.gd")
var escorte: Escorte
const Mule := preload("res://recit/mule.gd")
const COUPE := 56.4
const FIN := COUPE+41.
const PLANS := [0.,7.,14.,20.,28.5,50.4,COUPE,COUPE+4.,FIN]
var troupe := Colonne.new()
var voyageur: Mule
var temps := 0.
var fin: Node
var r: Node
var h: Heros
var ami: CharacterBody3D
var camera: Camera3D
var repere: Vector3
var prochain := 0
var plan := -1
var fin_voix := -1.

func installer(suite: Node) -> void:
	fin = suite
	r = fin.r
	h = fin.h
	ami = fin.ami
	camera = r.mise.camera
	camera.make_current()
	repere = h.global_position.lerp(ami.global_position,.5)
	add_child(troupe)
	troupe.installer(fin.t)
	r.dialogue = fin.arrivee
	ami.corps.poser(&"ecouter")
	h.corps.poser(&"ecouter")
	pas(0.)

func avancer() -> void:
	var suivant := FIN
	for t: float in PLANS:
		if t>temps+.001:
			suivant = t
			break
	if prochain<r.dialogue.size():
		suivant = minf(suivant,r.dialogue[prochain].seconde+(COUPE if voyageur else 0.))
	temps = suivant
	pas(0.)

func _cadre(de: Vector3,vers: Vector3,angle: float) -> void:
	camera.global_position = de
	camera.look_at(vers)
	camera.fov = angle

func _couper() -> void:
	plan += 1
	fin_voix = -1.
	r.mise.reflet.hide()
	if r.mise.mouvement: r.mise.mouvement.kill()
	if r.ligne>=0:
		r.ecran.effacer()
		r.ligne = -1
		h.corps.exprimer()
		ami.exprimer(&"repos")
	if plan==1:
		for f in troupe.lots: f.noeud.visible = f.brouillard
		escorte = Escorte.new()
		add_child(escorte)
		escorte.installer()
	elif plan==3:
		escorte.hide()
		escorte.queue_free()
		escorte = null
		for f in troupe.lots: f.noeud.show()
		troupe.dernier_pas = -1.
	elif plan==6:
		troupe.hide()
		voyageur = Mule.new()
		add_child(voyageur)
		voyageur.installer(fin)
		r.dialogue = fin.mule
		prochain = 0

func pas(dt: float) -> void:
	temps += dt
	if temps>=FIN:
		r.traces[r.etape.note_fait] = 1
		r._suite()
		return
	while PLANS[plan+1]<=temps: _couper()
	var t := temps-COUPE if voyageur else temps
	if voyageur:
		voyageur.pas(t,dt)
	elif plan!=4 or t<29:
		# Pendant le dialogue hors champ, la tête ralentit près du mur.
		# Elle reste au-delà du seuil sans déplacer le regard des garçons.
		troupe.pas(t-10. if plan==5 else t,0 if plan==0 or plan==5 else 1)
	if fin_voix>=0 and t>=fin_voix:
		fin_voix = -1.
		ami.exprimer(&"repos")
		h.corps.exprimer()
		if voyageur: voyageur.vieux.exprimer(&"repos")
	if prochain<r.dialogue.size() and t+.0001>=r.dialogue[prochain].seconde:
		_dire(r.dialogue[prochain])
	if r.ligne<0:
		_panorama(t)
		if escorte:
			escorte.pas(t,dt,troupe.premier,camera)
			r.mise.reflet.global_position = troupe.premier+Vector3(1.53,2.62,1.86)
			r.mise.reflet.light_energy = .84
			r.mise.reflet.show()
	elif voyageur and r.dialogue[r.ligne].qui=="vieux":
		var sujet := voyageur.vieux.global_position+Vector3.UP*1.45
		var place := Vector3(1.61,.71,2.25) if r.ligne!=7 else Vector3(2.24,.2,2.8)
		_cadre(sujet+place,sujet-Vector3.UP*.28,32.)
		r.mise.reflet.global_position = sujet+place*.6
	var loin := troupe.premier+Vector3.UP*2.
	if voyageur:
		var but := h.global_position+Vector3.UP*1.53 if t>7 and t<34 else voyageur.to_global(Vector3(0,1.85,-6))
		var regard := voyageur.vieux.global_position+Vector3.UP*1.5
		var page := voyageur.to_global(Vector3(0,1.27,-1.03))
		voyageur.vieux.corps.regarder(regard+(but-regard).normalized().lerp((page-regard).normalized(),voyageur.lecture.lecture))
		loin = voyageur.vieux.global_position+Vector3.UP*1.5
	var echange := (temps>=35.8 and temps<44.4) or (voyageur and t>35.)
	h.corps.regarder(ami.global_position+Vector3.UP*1.5 if echange else loin)
	ami.corps.regarder(h.global_position+Vector3.UP*1.53 if echange else troupe.premier+Vector3.UP*2.)
	h.corps.animer(Vector3.ZERO,true,dt)
	ami.rester(dt)

func _panorama(t: float) -> void:
	var tete := troupe.premier
	match plan:
		0:
			var u := smoothstep(.86,7.,t)
			_cadre(repere+Vector3(3.9+u*5,1.67+u*35,.43),repere.lerp(tete,.37)+Vector3.UP*1.12,38.-10*u)
		1:
			var u := smoothstep(7.,14.,t)
			_cadre(tete+Vector3(13.2-u*3.1,3.8-u*1.72,13.7-u*.6),tete+Vector3(-2.87,1.98,.65),24.5)
		2:
			var u := smoothstep(14.,20.,t)
			_cadre(tete+Vector3(6.-u*3.4,1.67+u*.44,9.45),tete+Vector3(-1.36,1.73,0),32.)
		3:
			var u := smoothstep(20.,28.5,t)
			_cadre(tete+Vector3(66,57+u*39,158-u*43),tete+Vector3(-132,-5,-9),45.)
		4,5:
			_cadre(repere+Vector3(3.4,1.65,-.27),repere+Vector3(-12,1.72,0),40.)
		6,7:
			var sol := voyageur.global_position
			var cote := Vector3(7.8,6.2,5.4) if plan==6 else Vector3(4.3,1.62,3.8)
			_cadre(sol+cote,sol+Vector3.UP*1.26,32.)
			r.mise.reflet.global_position = sol+Vector3(1.4,2.31,1.2)
			r.mise.reflet.light_energy = .83
			r.mise.reflet.show()

func _dire(phrase: Dictionary) -> void:
	r.ligne = prochain
	prochain += 1
	fin_voix = phrase.seconde+phrase.duree
	r.ecran.dire(r.donnees.personnages[phrase.qui].nom,phrase.texte,[],phrase.duree)
	var ibn: bool = phrase.qui=="ibn"
	h.corps.exprimer(&"parole" if ibn else &"repos",.67)
	ami.corps.exprimer(&"parole" if phrase.qui=="rachid" else &"repos",.67)
	if voyageur:
		voyageur.vieux.corps.exprimer(&"parole" if phrase.qui=="vieux" else &"repos",.55)
	if phrase.qui=="vieux":
		if r.mise.mouvement: r.mise.mouvement.kill()
		r.mise.reflet.show()
		r.mise.reflet.light_energy = 1.03
		return
	var yeux := (h.global_position if ibn else ami.global_position)+Vector3.UP*1.5
	var cote := -1. if ibn and temps>35.8 and temps<44.4 else 1.
	var de := yeux+Vector3(-1.07,.08,1.81*cote)
	r.mise.viser(de,yeux-Vector3.UP*.21,36,4.,1.02)
