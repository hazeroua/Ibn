extends Node
## Lire le signal tel qu'il arrive dans le nuanceur, après compression et
## fusion avec le portrait. Les bords sans UV ont aussi leur propre couleur.
const Couture := preload("res://corps/couture/personne.gd")
const Coupons := preload("res://corps/couture/outils/coupons.gd")
var erreurs := {}
var triangles := 0
var lots := 0
var paires := 0

func _ready() -> void:
	Couture.precharger()
	for table in [Couture._collection,Couture._simples]:
		for nom: String in table:
			var m: ArrayMesh=table[nom]
			for niveau in 4:
				_verifier(nom,niveau,m.get_meta(&"niveaux")[niveau*2],m.get_meta(&"port"))
	for faute in erreurs:
		print("REFUS ",faute," ",erreurs[faute])
	print("VERDICT bains ",lots," mailles, ",triangles," triangles, ",paires," paires, ",erreurs.size()," refus")
	get_tree().quit(int(not erreurs.is_empty() or lots<84))

func _verifier(nom: String,niveau: int,m: ArrayMesh,port: String) -> void:
	lots+=1
	var a := m.surface_get_arrays(0)
	var uv: PackedVector2Array=a[Mesh.ARRAY_TEX_UV]
	var tons: PackedColorArray=a[Mesh.ARRAY_COLOR]
	var index: PackedInt32Array=a[Mesh.ARRAY_INDEX]
	var prefixe := nom+" "+str(niveau)+" "
	var col := Coupons.encolure(a)
	if col.is_empty(): erreurs[prefixe+"col absent"]=0
	var piece := {}
	var codes := PackedByteArray()
	for ton in tons: codes.append(roundi(ton.a*255.)/64)
	# De proche en proche, les trois sommets de chaque face doivent
	# appartenir au même bain, même à la lisière du rectangle.
	for k in range(0,index.size(),3):
		var i := index[k]
		if uv[i].x<0: continue
		triangles+=1
		var b := codes[i]
		if codes[index[k+1]]!=b or codes[index[k+2]]!=b:
			erreurs[prefixe+"face mélangée"]=[i,uv[i],b]
		var u := uv[i]*1024.
		var cle := ""
		if u.x<=0:
			if col.has(i) and b!=1: erreurs[prefixe+"col"]=b
			continue
		if u.x<391 and u.y>=574 and u.y<=841:
			cle="manche D" if u.x<196 else "manche G"
		elif nom in Coupons.COURTES and a[0][i].y<.811 and (u.y>=790 or u.x>392 and u.y>784) and a[10][4*i] in [28,29,52,53]:
			cle="jambe G" if a[0][i].x<0 else "jambe D"
		elif u.x<574 and u.y<570: cle="torse"
		elif port=="capuchon" and u.x>578: cle="capuchon"
		else: cle="dessus"
		if cle=="dessus" and b!=2:
			erreurs[prefixe+"dessus"]=[u,b]
		if cle=="jambe G" or cle=="jambe D":
			if not piece.has("tons "+cle): piece["tons "+cle]=Vector4.ZERO
			piece["tons "+cle]+=Vector4(tons[i].r,tons[i].g,tons[i].b,1.)
		if piece.has(cle) and piece[cle]!=b:
			erreurs[prefixe+cle]=b
		piece[cle]=b
	for type: String in ["jambe","manche"]:
		if type=="jambe" and nom not in Coupons.COURTES: continue
		paires+=1
		var attendu := 3 if type=="jambe" else (2 if nom=="marchand" else 1)
		if piece.get(type+" G")!=attendu or piece.get(type+" D")!=attendu:
			erreurs[prefixe+type+" dépareillée"]=piece
	if piece.has("tons jambe G") and piece.has("tons jambe D"):
		# Le seroual garde sa couleur de base sous le bain du dessus.
		var g: Vector4=piece["tons jambe G"]
		var d: Vector4=piece["tons jambe D"]
		if (g/g.w-d/d.w).length()>.05:
			erreurs[prefixe+"couleur de fond"]=[g/g.w,d/d.w]
	if piece.get("torse")!=1 or (port=="capuchon" and piece.get("capuchon")!=1):
		erreurs[prefixe+"tunique"]=piece
