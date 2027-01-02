extends RefCounted
## Quatre prises, deux moments d'entrée par prise. Tout l'appui
## vient du clip, y compris le déplacement horizontal du bassin.
const Films := preload("res://foule/gestes/donnees/foulee.gd")
var index := -1
var force := 0.
var _reste := 0.
var _attente := 0.
var _appui := Vector3.ZERO
var _cote := 1
var _phase := 0
var _en_cours := false

func annuler(c: CorpsAnime) -> void:
	if _en_cours and c._etat in [&"attendre",&"ecouter",&"sol"]:
		c.arbre.set(c.P_ETAT,c._etat)
	_en_cours=false
	index=-1
	force=0.
	_attente=0.

func _choix(p: PassantFoule) -> int:
	# La consultation des voisins n'a lieu qu'à la prise d'appui.
	var pris := 1<<index if index>=0 else 0
	var foule := p.get_parent() as Foule
	if foule:
		for autre in foule.gens:
			if autre.visible and autre!=p and autre.geste.repos.index>=0 and autre.position.distance_squared_to(p.position)<36.:
				pris |= 1<<autre.geste.repos.index
	var preferer := (p.numero*3+_phase*5)%8
	if _phase%3==0:
		if p.profil==&"ancien":
			preferer = 3
		elif p.profil==&"porteur":
			preferer = 6
		elif p.enfant:
			preferer = 7
		elif p.profil==&"lettre":
			preferer = 5
	for i in 8:
		var n := (preferer+i*3)%8
		if not (pris & (1<<n)):
			return n
	return preferer

func changer(p: PassantFoule,n: int,direct: bool) -> void:
	_appui=p.position
	_cote = -_cote if index>=0 else (1 if p.numero%2 else -1)
	index=n
	_phase+=1
	_reste=6.25+fposmod(p.numero*2.813+_phase*3.419,8.5)
	var c := p.corps
	if direct: force=1.
	if c._etat not in [&"attendre",&"ecouter",&"sol"]: return
	var variante := (n>>1)%2
	var etat: StringName=Films.REPOS[2*variante+int(_cote>0)]
	var a := c.arbre.get_animation("corps/"+String(etat))
	var debut := fposmod(.61803398875*p.numero+.27*(n>>2)+.113*_phase,1.)
	c.arbre.set(c.P_ETAT,etat)
	c.arbre.set("parameters/"+String(etat)+"/seek_request",debut*a.length)
	_en_cours=true

func main_posee(_sens: int) -> int:
	# La mesure porte sur les deux tombés latéraux de la tenue.
	return 3

func avancer(p: PassantFoule, libre: bool, dt: float) -> void:
	var c := p.corps
	# Un corps lointain peut ne pas avoir relu son clip de marche.
	var arret := (p.velocity*Vector3(1,0,1)).length_squared()<.0144 and (c._avant<.12 or p._coince>.32)
	if index>=0 and _appui.distance_squared_to(p.position)>.25: annuler(c)
	if libre and arret and not p.assis and not c.get_meta(&"accroupi",false) and not c.rang and c.equilibre._impact<=0 and c.equilibre._reprise<=0:
		_attente += dt
		_reste -= dt
		if index<0 and _attente<.12 and p._coince<.24:
			return
		if index<0 or _reste<=0:
			changer(p,_choix(p),false)
		force = minf(1.,force+dt*2.7)
	elif index>=0:
		annuler(c)
