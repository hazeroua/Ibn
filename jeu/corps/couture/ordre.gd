extends RefCounted
## Ordre du patron. La même table sert à l'import et au lancer de rayons.
## Un bord replié fait encore partie du lé, quelle que soit sa teinture.
const Coupons:=preload("res://corps/couture/outils/coupons.gd")
enum Couche { PEAU, PANTALON, TUNIQUE, TABLIER, GILET, CAPE, CEINTURE, MAIN }
const NOMS:=["peau","pantalon","tunique","tablier","gilet","cape","ceinture","main"]

static func lire(a: Array,nom: String,port: String,niveau: int) -> PackedVector2Array:
	var cols:=Coupons.encolure(a)
	var uv: PackedVector2Array=a[4]
	var p: PackedVector3Array=a[0]
	var os: PackedInt32Array=a[10]
	var retour:=PackedVector2Array()
	retour.resize(uv.size())
	var large:=0
	var bord:=-1
	var pas:=0
	for i in uv.size():
		var carte:=uv[i]*1024.
		var couche:=Couche.PEAU
		var fil:=0.
		if carte.x<0: continue
		if carte.x>0:
			if i==0 or uv[i-1].y!=uv[i].y: large=0
			large+=1
			pas=0
			if Coupons.bain(carte,nom,port)==Coupons.SEROUAL:
				couche=Couche.PANTALON
			elif carte.x<574 and carte.y<570:
				couche=Couche.TUNIQUE
				fil=1. if carte.x<288 else -1.
				if niveau==0: pas=2
			elif carte.x<392:
				couche=Couche.TUNIQUE
				if niveau==0: pas=3
			elif port in ["cuir","tablier"]:
				couche=Couche.TABLIER
				fil=1.
			elif port=="gilet":
				couche=Couche.GILET
				fil=1. if carte.y>415 else -1.
			else:
				couche=Couche.CAPE
			bord=i
		elif pas and i<=bord+pas*large:
			retour[i]=retour[bord-large+1+(i-bord-1)/pas]
			continue
		elif cols.has(i):
			couche=Couche.TUNIQUE
		elif os[4*i] in [1,2,69,71] and p[i].y>.68 and p[i].y<1.09:
			couche=Couche.CEINTURE
		retour[i]=Vector2(float(couche),fil)
	return retour
