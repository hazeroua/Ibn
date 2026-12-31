extends "res://ecrans/plume.gd"
## Marge fixe du portulan. La graduation se dilate avec le tracé,
## sans recomposer les chiffres ni le reste de la page.
const AXE := 1664.0
const PAS := [500,200,100,50,25]
var surplus := Vector2.ZERO
var pad := false
var ville := false
var duree := ""
var _barres: Array[Node2D] = []
var _nombres: Array[Node2D] = []
@onready var _titre := Node2D.new()


func _ready() -> void:
	preparer()
	for i in PAS.size():
		var b := Node2D.new()
		var n := Node2D.new()
		add_child(b)
		add_child(n)
		b.position = Vector2(AXE,556)
		n.position = Vector2(AXE,519)
		b.draw.connect(_barre.bind(b))
		n.draw.connect(_chiffre.bind(n,i))
		_barres.append(b)
		_nombres.append(n)
	add_child(_titre)
	_titre.draw.connect(_sous_titre)


func graduer(zoom: float) -> void:
	var j := 0
	while j<PAS.size()-1 and PAS[j]*zoom>258:
		j += 1
	for i in PAS.size():
		_nombres[i].visible = i==j
		_barres[i].visible = i==j
	_barres[j].scale.x = PAS[j]*zoom/200.0
	if ville != (zoom>1.55):
		ville = not ville
		_titre.queue_redraw()


func _barre(b: Node2D) -> void:
	b.draw_rect(Rect2(-100,-3,200,6),ENCRE)
	b.draw_rect(Rect2(0,-2,99,4),CLAIR)
	for x in [-100,0,100]:
		b.draw_line(Vector2(x,-10),Vector2(x,10),ENCRE,3)


func _chiffre(n: Node2D,i: int) -> void:
	var mot := "%d m" % PAS[i]
	var l := chiffres.get_string_size(mot,HORIZONTAL_ALIGNMENT_LEFT,-1,28).x
	n.draw_string(chiffres,Vector2(-l/2,9),mot,HORIZONTAL_ALIGNMENT_LEFT,-1,28,LAPIS)


func _sous_titre() -> void:
	var mot := "La médina" if ville else "et son pays"
	var l := italique.get_string_size(mot,HORIZONTAL_ALIGNMENT_LEFT,-1,49).x
	_titre.draw_string(italique,Vector2(AXE-l/2,194),mot,HORIZONTAL_ALIGNMENT_LEFT,-1,49,ROUGE)


func _draw() -> void:
	var haut := -surplus.y*0.5
	var gauche := -surplus.x
	var hauteur := 1080+surplus.y
	draw_texture_rect_region(planche,Rect2(1480,haut,440,hauteur),Rect2(1152,0,520,941))
	draw_texture_rect_region(planche,Rect2(gauche,haut,46,hauteur),Rect2(866,0,55,941))
	for y in [haut,1038-haut]:
		draw_texture_rect_region(planche,Rect2(46+gauche,y,1434-gauche,42),Rect2(960,0 if y==haut else 905,580,36))
	var cadre := Rect2(44+gauche,40+haut,1438-gauche,hauteur-80)
	for i in 3:
		draw_rect(cadre.grow(i*4),[LAPIS,OR,ROUGE][i],false,3)
	for x in [44+gauche,1482]:
		for y in [40+haut,1040-haut]:
			motif(SCEAU,x,y,64,64)
	ecrire("Tunis",AXE,108,90,ENCRE,gras,315,false)
	filet(AXE-116,237,232)
	fleur(AXE,236,48)
	motif(SCEAU,AXE,382,204,204)
	ecrire("N",AXE,308,26,CREME,chiffres,48,false)
	ecrire("O",AXE-126,381,27,LAPIS,chiffres)
	ecrire("E",AXE+126,381,27,LAPIS,chiffres)
	for i in 8:
		var v := Vector2.UP.rotated(i*PI/4)
		var pointe := Vector2(AXE,382)+v*(55 if i%2==0 else 33)
		var centre := Vector2(AXE,382)
		var c := ROUGE if i==0 else (CREME if i==4 else OR)
		for s in [-1,1]:
			draw_colored_polygon(PackedVector2Array([centre,centre+v.orthogonal()*s*10,pointe]),
				c if s==1 else c.lightened(0.35))
	draw_circle(Vector2(AXE,382),8,CLAIR)
	if duree.is_empty():
		ecrire("Poser un repère",AXE,628,43,ROUGE,gras,324)
	else:
		ecrire(duree,AXE,605,38,ROUGE,gras,314)
		ecrire("au galop, en ligne droite",AXE,649,32,ENCRE,italique,326)
	_commande("A" if pad else "Clic", "Poser",696)
	_commande("X" if pad else "Clic droit", "Effacer",740)
	filet(AXE-123,765,246)
	_commande("Stick G" if pad else "Glisser", "Déplacer",800)
	_commande("Stick D" if pad else "Molette", "Zoom",845)
	_commande("Y" if pad else "Tab", "Pays / ville",891)
	ecrire("B    Retour" if pad else "Échap    Retour",AXE,974,34,ROUGE,chiffres,306)


func _commande(touche: String, geste: String, y: float) -> void:
	ecrire(touche,AXE-86,y,26,LAPIS,chiffres,143)
	ecrire(geste,AXE+77,y,27,ENCRE,kufi,157)
