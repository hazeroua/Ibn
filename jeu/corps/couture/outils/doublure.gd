extends RefCounted
## Remplacer la partie toujours couverte par le vrai panneau du tablier.
## Ses deux retours latéraux rejoignent la tunique, la doublure passe
## sous le lien. Les deux lèvres de la couture partagent leurs poids.
const Ordre:=preload("res://corps/couture/ordre.gd")
const C:=Ordre.Couche

static func _grille(a: Array,couche: int) -> Array:
	var grille: Array=[]
	var uv: PackedVector2Array=a[4]
	var carte: PackedVector2Array=a[5]
	for i in uv.size():
		if carte[i].x!=couche or carte[i].y<=0. or uv[i].x<=0.: continue
		if grille.is_empty() or uv[i-1].y!=uv[i].y:
			grille.append([])
		grille.back().append(i)
	return grille

static func _debut(a: Array,g: Array,hauteur: float) -> int:
	var meilleur:=INF
	var rang:=0
	for j in g.size():
		var i: int=g[j][g[j].size()/2]
		var ecart:=absf(a[0][i].y-hauteur)
		if ecart<meilleur:
			meilleur=ecart
			rang=j
	return rang

# Raccorder deux lignes d'échantillonnages différents sans croiser les fils.
static func _joindre(index: PackedInt32Array,l: Array,r: Array,inverse: bool) -> void:
	var u:=0
	var v:=0
	var fin:=l.size()-1
	var bout:=r.size()-1
	while u<fin or v<bout:
		var premier: int=l[u]
		var second: int=r[v]
		index.append(second if inverse else premier)
		index.append(premier if inverse else second)
		if v==bout or (u<fin and (u+1)*bout<=(v+1)*fin):
			u+=1
			index.append(l[u])
		else:
			v+=1
			index.append(r[v])

static func coudre(a: Array,formes: Array,niveau: int,cuir: bool) -> void:
	var g:=_grille(a,C.TUNIQUE)
	var b:=_grille(a,C.TABLIER)
	var depart:=_debut(a,g,.982)
	var plis:=_debut(a,b,.99) if cuir else 0
	var largeur: int=g[0].size()
	var cote:=2 if largeur>=15 else 1
	var fin:=largeur-1-cote
	var masque:={}
	var reserve: Array=[]
	for j in range(depart,g.size()):
		for u in range(cote,fin+1):
			var id: int=g[j][u]
			masque[id]=true
			if j>depart and u>cote and u<fin: reserve.append(id)
			if j==g.size()-1 and niveau==0:
				for t in 2: masque[g.back().back()+1+2*u+t]=true
	var avant: PackedInt32Array=a[12]
	var index:=PackedInt32Array()
	for i in range(0,avant.size(),3):
		if masque.has(avant[i]) and masque.has(avant[i+1]) and masque.has(avant[i+2]): continue
		index.append(avant[i])
		index.append(avant[i+1])
		index.append(avant[i+2])
	# Réemployer les sommets du dessous pour le retour du cuir. En très
	# basse définition, l'épaisseur disparaît sous la taille du pixel.
	var necessaire:=2*(g.size()-depart-1)+fin-cote+1
	if reserve.size()<necessaire or avant.size()-index.size()<3*(necessaire+b[0].size()+2*b.size()):
		return
	var surface: Array=[a]+formes
	# Le rabat s'enroule sur le haut de l'ouverture. Garder le plastron
	# et l'ourlet intérieur à des profondeurs distinctes dans chaque pli.
	for s: Array in surface:
		for j in range(maxi(0,depart-2),depart+1):
			for k in range(cote,fin+1):
				var t: int=g[j][k]
				s[0][t].z+=(.042 if cuir else .050)*smoothstep(depart-3.,depart-1.,j)
				if not cuir and formes.size()>1 and is_same(s,formes[1]) and j==depart:
					s[0][t].y-=.021
	var tour: Array=g[depart].slice(cote,fin+1)
	var gauche: Array=[]
	var droite: Array=[]
	var cuir_g: Array=[]
	var cuir_d: Array=[]
	for j in range(plis,b.size()):
		cuir_g.append(b[j][0])
		cuir_d.append(b[j].back())
	var doubles:={}
	for j in range(depart,g.size()):
		gauche.append(g[j][cote])
		droite.append(g[j][fin])
	for chemin: Array in [tour,gauche,droite]:
		for i in chemin.size():
			var id: int=chemin[i]
			if not doubles.has(id):
				var t: int=reserve.pop_back()
				var couleur: Color=a[3][b[plis][0]]
				a[3][t]=Color(couleur.r*.68,couleur.g*.68,couleur.b*.68,couleur.a)
				a[4][t]=a[4][b[plis][0]]
				a[5][t]=Vector2(3.25,a[5][id].y) # Retour cousu, mêmes contacts que la lisière.
				for k in 4:
					a[10][4*t+k]=a[10][4*id+k]
					a[11][4*t+k]=a[11][4*id+k]
				for s: Array in surface:
					s[0][t]=s[0][id]
					s[1][t]=s[1][id]
					for k in 4: s[2][4*t+k]=s[2][4*id+k]
				doubles[id]=t
			chemin[i]=doubles[id]
	_joindre(index,tour,b[plis],false)
	_joindre(index,gauche,cuir_g,true)
	_joindre(index,droite,cuir_d,false)
	assert(index.size()<=avant.size())
	a[12]=index
