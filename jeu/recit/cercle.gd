extends RefCounted
## Les deux cercles partagent la fabrique de la rue et la caméra du récit.
const Acteur := preload("res://recit/acteur.gd")
const PROFILS := {
	"abd_salam":["ancien","burnous",0], "younes":["apprenti","ceinte",1],
	"eleve1":["apprenti","ceinte",0], "eleve2":["apprenti","ceinte",3],
	"eleve3":["lettre","ceinte",0], "bousaid":["marchand","ample",3],
	"auditeur1":["marchand","ceinte",2],"auditeur2":["mere","foulard",1],
	"auditeur3":["porteur","ceinte",1],"auditeur4":["garcon","ceinte",0],
	"auditeur5":["lettre","burnous",2],"auditeur6":["tisseuse","foulard",0],
	"auditeur7":["marchand","ample",1],"petit":["garcon","ceinte",1],"petite":["garcon","ceinte",3]
}
const ECOLE := ["abd_salam","younes","eleve1","eleve2","eleve3"]
const PLACE := ["bousaid","auditeur1","auditeur2","auditeur3","auditeur4","auditeur5","auditeur6","auditeur7","petit","petite"]
const ENFANTS := ["auditeur4","petit","petite"]
var r: Node
var h: Heros
var gens: Dictionary[String,Acteur] = {}
var babouches := preload("res://recit/babouches.gd").new()
var temps := 0.0
var effet := ""
var locuteur := ""
var cible := Vector3.ZERO
var suivant := 0
var lecon := false
var assis := false
var eleves := false
var rue := false
const Mise := preload("res://recit/mise.gd")
var mise: Mise
var place: Vector3
var axe: Vector3
var cote: Vector3
var ecole: Dictionary
const Teinture := preload("res://recit/teinture.gd")
var pieds: Array[Teinture] = []
var plans := ""
var chair: MeshInstance3D
var ombre: GeometryInstance3D.ShadowCastingSetting
var transparence := 0.0
var montre := false

func installer(recit: Node) -> void:
	r = recit
	h = r.h
	mise = r.mise
	chair = mise.ibn.squelette.get_node(^"Chair")
	ecole = r.lieux.ecole.salle
	place = r.lieux.points.lecon_place
	axe = (r.lieux.points.maitre-place).normalized()
	cote = Vector3(axe.z,0,-axe.x)
	if cote.dot(r.lieux.points.younes-place)<0:
		cote = -cote
	r.add_child(babouches)
	babouches.installer(mise.ibn)
	for id: String in PROFILS:
		var p: Array = PROFILS[id]
		var a := Acteur.new()
		r.add_child(a)
		a.installer(id,r.donnees.personnages.get(id,{}),r.rachid.reseau,
			{"profil":p[0],"tenue":p[1],"variante":p[2]})
		gens[id] = a
		a.hide()
		if id in ECOLE:
			var teinte := preload("res://recit/teinture.gd").new()
			teinte.installer(a.corps,false)
			pieds.append(teinte)

func ouvrir() -> void:
	lecon = r.id=="m2_lecon" or r.id=="m2_matin"
	assis = false
	plans = ""
	locuteur = ""
	effet = ""
	var places: Dictionary = r.donnees.mission2.etapes[0].monde.acteurs
	rue = lecon or r.id=="m2_conteur" or r.id=="m2_envoi" or r.id=="m2_retour" or r.id=="m2_convaincre" or r.id=="m2_tambours" or r.id=="libre"
	for nom: String in PLACE:
		var a := gens[nom]
		a.visible = rue
		if rue:
			a.poser(places[nom].ancre if places.has(nom) else nom)
			if nom!="bousaid":
				a.regard(_yeux("bousaid"),1)
				a.corps.poser(&"assis" if nom in ENFANTS else &"ecouter")
			else:
				a.regard(r.lieux.points.auditeur4+Vector3.UP*1.65,1)
				a.corps.poser(&"parler")
			a.corps.decaler()
	if not lecon:
		gens.abd_salam.visible = rue
		if rue:
			gens.abd_salam.poser("abd_salam")

func ecole_visible(oui: bool) -> void:
	if not lecon or eleves==oui:
		return
	eleves = oui
	for i in ECOLE.size():
		var id: String = ECOLE[i]
		var a := gens[id]
		a.visible = oui
		pieds[i].dechausser(oui)
		if oui:
			a.poser("maitre" if i==0 else id)
			var vers := place if i==0 else gens.abd_salam.global_position
			a.regard(vers+Vector3.UP*.8,1)
			a.corps.poser(&"assis")
			a.corps.decaler()

# La caméra de marche est arrêtée pendant le contrechamp. Le dernier mur
# rencontré peut avoir laissé le corps transparent ou réduit à son ombre.
func montrer_ibn(oui: bool) -> void:
	if oui==montre:
		return
	montre = oui
	if oui:
		ombre = chair.cast_shadow
		transparence = chair.transparency
		chair.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		chair.transparency = 0
	else:
		chair.cast_shadow = ombre
		chair.transparency = transparence

func ranger() -> void:
	montrer_ibn(false)
	ecole_visible(false)
	for a: Acteur in gens.values():
		a.hide()
		a.main.active = false
	babouches.montrer(false)
	locuteur = ""

func dedans(p: Vector3) -> bool:
	return p.x>ecole.x0 and p.x<ecole.x1 and p.z>ecole.z0 and p.z<ecole.z1 and absf(p.y-ecole.sol)<1.9

func _yeux(nom: String) -> Vector3:
	if nom=="ibn":
		return h.global_position+Vector3.UP*(.79 if assis else 1.55)
	var a := gens[nom]
	return a.global_position+Vector3.UP*(.79 if lecon and nom in ECOLE or nom in ENFANTS else a.hauteur)

func asseoir() -> void:
	assis = true
	mise.ibn.poser(&"assis")

func remarque() -> void:
	babouches.tomber(h.global_position+Vector3.UP*.02-axe*.1+cote*.23)
	for id: String in ECOLE:
		gens[id].corps.regarder(_yeux("ibn"))
	gens.abd_salam.exprimer(&"parole")

func phrase(p: Dictionary) -> void:
	montrer_ibn(true)
	temps = 0
	locuteur = p.qui
	effet = p.get("fait",p.get("geste",""))
	suivant = 0
	match effet:
		"tombe": remarque()
		"asseoir": asseoir()
	var public_cercle := ECOLE if lecon else PLACE
	var face := "ibn" if locuteur=="abd_salam" else "abd_salam"
	if r.id=="m2_conteur":
		face = "auditeur1" if locuteur=="bousaid" else "bousaid"
	elif locuteur=="younes":
		face = "ibn"
	elif effet=="pencher":
		face = "younes"
	cible = _yeux(locuteur)
	var regard := _yeux(face)
	for id: String in public_cercle:
		var a := gens[id]
		a.exprimer(&"repos")
		if not lecon and not id in ENFANTS:
			a.corps.poser(&"ecouter")
	mise.ibn.exprimer(&"parole" if locuteur=="ibn" else &"repos")
	mise.ibn.regarder(regard if locuteur=="ibn" else cible)
	if not lecon:
		mise.ibn.poser(&"parler" if locuteur=="ibn" else &"ecouter")
	if locuteur!="ibn":
		var a := gens[locuteur]
		a.exprimer(&"surprise" if effet=="peur" and not lecon else &"parole")
		a.corps.regarder(regard)
		if not lecon:
			a.regard(regard,.22)
			a.corps.poser(&"parler")
			if effet=="montrer" or effet=="saluer":
				a.main.saluer(effet,a.to_local(regard)-Vector3.UP*1.35)
	if lecon:
		_plan_lecon(p.plan)
	elif r.id=="m2_conteur":
		_conteur()
	else:
		gens.abd_salam.corps.regarder(_yeux("ibn"))
		gens.abd_salam.exprimer(&"parole" if locuteur=="abd_salam" else &"repos")
		gens.abd_salam.corps.poser(&"parler" if locuteur=="abd_salam" else &"ecouter")
		_envoi(regard)

func avancer(dt: float) -> void:
	babouches.avancer(dt)
	temps += dt
	if r.ligne>=0 and not locuteur.is_empty() and (lecon or r.id=="m2_conteur"):
		var groupe := ECOLE if lecon else PLACE
		while suivant<groupe.size() and temps>.12+.115*suivant:
			var id: String = groupe[suivant]
			suivant += 1
			if id==locuteur:
				continue
			var a := gens[id]
			a.corps.regarder(cible)
			if effet=="rire":
				a.corps.exprimer(&"sourire",.71)
			elif effet=="peur" or not lecon and r.ligne in [2,3]:
				a.corps.exprimer(&"surprise",.64)
			elif not lecon and r.ligne==1 and suivant%2:
				a.corps.exprimer(&"sourire",.71)
	for nom: String in gens:
		var a := gens[nom]
		if a.visible and h.global_position.distance_squared_to(a.global_position)<3600:
			a.rester(dt)

func _plan_lecon(plan: String) -> void:
	if plan==plans:
		return
	plans = plan
	var m := gens.abd_salam.global_position
	var haut := Vector3.UP
	match plan:
		"large": mise.viser(m-axe*.96-cote*2.64+haut*1.38,place.lerp(m,.46)+haut*.86,49,3,.78)
		"debout": mise.viser(place+axe*1.53-cote*.47+haut*1.46,place+haut*1.37,36,3,.58)
		"maitre": mise.viser(m-axe*1.44+cote*.28+haut*.86,m+haut*.528,36,5,.85)
		"ibn": mise.viser(place+axe*1.31-cote*.32+haut*.89,place+haut*.65,37,4,.72)
		"voisins":
			var milieu := place.lerp(gens.younes.global_position,.5)
			mise.viser(milieu+axe*1.53+haut*.92,milieu+haut*.61,42,6,.76)
		"cercle": mise.viser(m-axe*.21+cote*.63+haut*1.36,place+cote*.72+haut*.62,56,4,.73)

func _conteur() -> void:
	var c := gens.bousaid.global_position
	if locuteur=="auditeur1":
		mise.viser(c+Vector3(-.2,1.26,-1.62),cible-Vector3.UP*.34,39,4,.71)
	elif r.ligne==0 or r.ligne==2:
		estrade(c,43)
	else:
		mise.viser(c+Vector3(.54,1.41,-2.62),cible-Vector3.UP*.45,39,4,.86)

func estrade(c: Vector3, angle: float) -> void:
	var de: Vector3 = r.lieux.points.auditeur1.lerp(r.lieux.points.auditeur2,.5)+Vector3.UP*.025
	mise.viser(de+Vector3(0,1.54,-1.23),c+Vector3.UP*.97,angle,6,.96)
	mise.reflet.global_position = c+Vector3(-.54,2.4,-1.68)

func _envoi(regard: Vector3) -> void:
	var d := regard-cible
	d.y = 0
	d = d.normalized()
	var cote_vue := d.cross(Vector3.UP)*(.78 if locuteur=="ibn" else -.78)
	mise.viser(cible+d*1.69+cote_vue,cible-Vector3.UP*.34,44,5,.6)
