extends Node
## Retouche des pistes de prise dans le repère du poignet droit.
## La lecture en miroir retourne la base et la totalité des doigts.
const CHEMIN := "res://corps/naturel/locaux.res"
func _ready() -> void:
	var locaux := load(CHEMIN) as AnimationLibrary
	for nom in locaux.get_animation_list():
		var a := locaux.get_animation(nom)
		if nom.begins_with("livre_"):
			# La couverture passe entre le pouce opposé et les deux
			# premiers doigts. Les deux autres s'enroulent sous le livre.
			_pli(a,"index",Vector3(.048,.038,.06))
			_pli(a,"majeur",Vector3(.066,.072,.089))
			_pli(a,"annulaire",Vector3(.116,.294,.215))
			_pli(a,"auriculaire",Vector3(.25,.39,.244))
			_ecrire(a,"pouce1D",Quaternion.from_euler(Vector3(-.25,.36,-.22)))
			_ecrire(a,"pouce2D",Quaternion.from_euler(Vector3(-.22,.14,-.24)))
			_ecrire(a,"pouce3D",Quaternion.from_euler(Vector3(-.17,.23,.09)))
		if nom.begins_with("tapis_"):
			# Avant-bras en supination. Le rouleau repose dans la paume.
			_bras(a,"D",Vector3(.215,.32,.38),1.08,Vector3(.04,-1.865,-.21))
			_pli(a,"index",Vector3(.058,.21,.115))
			_pli(a,"majeur",Vector3(.085,.24,.135))
			_pli(a,"annulaire",Vector3(.015,.20,.135))
			_pli(a,"auriculaire",Vector3(-.06,.16,.12))
			_pouce(a,"D",-.12,-.32,.42)
		if nom.begins_with("jarre_"):
			_anse(a,"D",JARRE)
			_ecrire(a,"mainD",preload("res://corps/naturel/limites.gd").poignet(Quaternion(.032438,-.827704,-.117608,.547742).normalized()*Quaternion(Vector3.RIGHT,-.83),-1.))
		if nom.begins_with("panier_"):
			for cote in ["D","G"]:
				_bras(a,cote,Vector3(.92,.065,.09),.123,Vector3(-.61,-.03,-.05))
				_anse(a,cote,PANIER)
		if nom.begins_with("seau_"):
			_anse(a,"D",SEAU)
		if nom.begins_with("tisser_"):
			_pli(a,"index",Vector3(.50,.75,.42))
			_pli(a,"majeur",Vector3(.55,.82,.46))
			_pli(a,"annulaire",Vector3(.62,.85,.51))
			_pli(a,"auriculaire",Vector3(.64,.94,.55))
		if nom.begins_with("legume_"):
			_pli(a,"index",Vector3(.55,.79,.43))
			_pli(a,"majeur",Vector3(.61,.85,.46))
			_pli(a,"annulaire",Vector3(.66,.93,.52))
			_pli(a,"auriculaire",Vector3(.67,.97,.55))
		if nom.begins_with("tisser_") or nom.begins_with("gobelet_") or nom.begins_with("legume_") or nom.begins_with("peser_"):
			_ecrire(a,"pouce1D",Quaternion.from_euler(Vector3(-.27,.33,-.105)))
			_ecrire(a,"pouce2D",Quaternion.from_euler(Vector3(-.22,.18,-.193)))
			_ecrire(a,"pouce3D",Quaternion.from_euler(Vector3(-.18,.19,.09)))
	print("Pistes locales ",locaux.get_animation_list().size())
	get_tree().quit(int(ResourceSaver.save(locaux,CHEMIN,ResourceSaver.FLAG_COMPRESS)!=OK))

func _pli(a: Animation,doigt: String,angles: Vector3) -> void:
	for i in 3:
		_ecrire(a,doigt+str(i+1)+"D",Quaternion(Vector3.BACK,-angles[i]))

func _ecrire(a: Animation,os: String,valeur: Quaternion) -> void:
	var v := a.find_track(NodePath("Squelette:"+os),Animation.TYPE_ROTATION_3D)
	if v<0: return
	for k in a.track_get_key_count(v): a.track_set_key_value(v,k,valeur)

func _bras(a: Animation,cote: String,haut: Vector3,pli: float,bas: Vector3) -> void:
	var sens := -1. if cote=="G" else 1.
	var q := Quaternion.from_euler(haut*Vector3(1,sens,sens))
	var main := Quaternion.from_euler(bas*Vector3(1,sens,sens))
	main=preload("res://corps/naturel/limites.gd").poignet(main,-sens)
	_ecrire(a,"bras"+cote,q)
	_ecrire(a,"deltoide"+cote,Quaternion.IDENTITY.slerp(q,.5))
	_ecrire(a,"avantBras"+cote,Quaternion(Vector3.RIGHT,pli))
	_ecrire(a,"coude"+cote,Quaternion(Vector3.RIGHT,pli*.5))
	_ecrire(a,"radius"+cote,Quaternion.IDENTITY.slerp(Quaternion(0,main.y,0,main.w).normalized(),.58))
	_ecrire(a,"main"+cote,main)

# Un triplet par doigt, du pouce à l'auriculaire. Mesures de portages.gd.
const JARRE := [Vector3(-.35,.288,-.17),Vector3(.306,.988,.565),Vector3(.448,1.154,.875),Vector3(.519,1.154,.565),Vector3(.59,1.071,.72)]
const PANIER := [Vector3(-.53,.424,-.09),Vector3(.377,1.403,.72),Vector3(.874,1.32,.72),Vector3(.874,1.237,.875),Vector3(.732,1.237,.72)]
const SEAU := [Vector3(-.206,.22,-.09),Vector3(.519,1.154,.565),Vector3(.59,1.237,.875),Vector3(.59,1.237,.565),Vector3(.519,1.071,.565)]

func _anse(a: Animation,cote: String,angles: Array) -> void:
	var signe := -1. if cote=="D" else 1.
	var doigts := ["index","majeur","annulaire","auriculaire"]
	for i in 4:
		for k in 3:
			_ecrire(a,doigts[i]+str(k+1)+cote,Quaternion(Vector3.BACK,signe*angles[i+1][k]))
	_pouce(a,cote,angles[0].x,angles[0].y,angles[0].z)

func _pouce(a: Animation,cote: String,x: float,y: float,z: float) -> void:
	var signe := 1. if cote=="D" else -1.
	_ecrire(a,"pouce1"+cote,Quaternion.from_euler(Vector3(x,y*signe,z*signe)))
	_ecrire(a,"pouce2"+cote,Quaternion.from_euler(Vector3(-.19,.13*signe,z*signe*.67)))
	_ecrire(a,"pouce3"+cote,Quaternion.from_euler(Vector3(-.13,.14*signe,-.08*signe)))