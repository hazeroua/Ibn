extends RefCounted
## Comme dans scenes.js, les lignes donnent la seconde, le geste et sa durée.
## [P] Métiers et horaires de vendeurs.js, seuils.js et scenes_champs.js.
## Une ligne vide laisse retomber les bras. Le dernier temps libère la place.
const HEURES := [
	Vector2(0,0), Vector2(4.6,0), Vector2(5.3,.08), Vector2(6.5,.2), Vector2(8,.5),
	Vector2(9.5,.85), Vector2(10.6,1), Vector2(12,.95), Vector2(12.9,.5),
	Vector2(13.6,.24), Vector2(14.8,.22), Vector2(15.8,.55), Vector2(17,.85),
	Vector2(17.9,.7), Vector2(18.8,.36), Vector2(19.7,.14), Vector2(20.8,.03),
	Vector2(21.5,0), Vector2(24,0)]
const FORGE := [6.4,12.5,15,18.6]
const BALAI := [6,10.6,16,19]
const EAU := [6,11.8,15.6,19.2]
const FRAIS := [6.8,13,15,20.6]
const JOUR := [6.4,20.2]
const MARCHANDISES := [&"jarre",&"cabas",&"fagot",&"ballot",&"outre",&"tapis",&"seau",&"sac",&"paquet",&"pain"]
const ACCESSOIRES := {
	&"eau":&"seau", &"balai":&"balai", &"trier":&"legume", &"boire":&"gobelet",
	&"repos":&"livre", &"drap":&"plier", &"achat":&"panier", &"porter":&"panier", &"pain":&"pain"}
const PAS := {
	&"eau":[[0,&"puiser",5.2],[6,&"charger",2.5],[9.6,&"rire",1.6],[13,&"puiser",5.8],[20,&"charger",3.1],[25]],
	&"balai":[[0,&"balayer",7.6],[8.6,&"front",2.2],[12,&"balayer",5.7],[19,&"souffler",2.1],[23,&"balayer",3.8],[29]],
	&"marteler":[[0,&"marteler",5.5],[6,&"examiner",3],[9.4,&"marteler",3.3],[13.4,&"offre",1.9],[16.2,&"marteler",2.9],[20,&"examiner",1.7],[22.4,&"marteler",5.1],[28,&"examiner",3.2],[33]],
	&"petrir":[[0,&"petrir",6.8],[7.8,&"front",1.6],[11,&"petrir",8.5],[21,&"examiner",2.6],[25]],
	&"peser":[[0,&"ranger",4.4],[5,&"peser",4.2],[10,&"compte",1.6],[12.2,&"peser",4.5],[17.4,&"ranger",3.9],[22,&"offre",1.5],[24.5,&"peser",5.2],[31]],
	&"mesurer":[[0,&"peser",5.3],[6,&"ranger",4.4],[11,&"peser",4.1],[16,&"examiner",2],[19,&"ranger",4.7],[24.5]],
	&"plier":[[0,&"plier",5.6],[6.2,&"examiner",1.8],[8.6,&"ranger",4.6],[14,&"plier",4.6],[19.4,&"ranger",4.1],[24]],
	&"tisser":[[0,&"tisser",5.5],[7,&"examiner",2],[10,&"tisser",6],[17,&"ranger",3.7],[22]],
	&"trier":[[0,&"nettoyer",4.3],[5,&"ranger",3.2],[9.8,&"nettoyer",5],[16,&"souffler",2.2],[20,&"charger",3],[24]],
	&"porter":[[0,&"poser",4.4],[6,&"souffler",3.1],[11,&"examiner",2.7],[16,&"charger",3.6],[21]],
	&"boire":[[0,&"boire",3.7],[5,&"souffler",2.3],[9,&"boire",4.4],[15,&"front",2.2],[20]],
	&"repos":[[0,&"examiner",6],[7,&"ranger",3.4],[11,&"examiner",8],[21,&"souffler",3.2],[26]],
	&"drap":[[0,&"examiner",3],[4,&"palper",4.4],[9,&"refuse",2],[12,&"palper",3.9],[17,&"plier",3.5],[22]],
	&"achat":[[0,&"montre",2],[4,&"refuse",1.7],[7,&"compte",1.6],[11,&"payer",3],[15,&"ranger",2.6],[19,&"charger",2],[22]],
	&"pain":[[0,&"ranger",4],[5,&"examiner",3],[9,&"ranger",4],[14,&"souffler",2.2],[18,&"charger",2.8],[22]],
}
## [F] Repères des répliques d'origine. Le jeu reste muet.
const REPLIQUES := {
	&"marteler": {13.4:"Et moi, deux fois le fer. La même hache, oui."},
	&"eau": {9.6:"Je lui ai dit : la lune ne fait pas la vaisselle."}
}

static func ouvert(h: float, plages: Array) -> bool:
	for i in range(0,plages.size(),2):
		if h>=plages[i] and h<plages[i+1]:
			return true
	return false

const OUTILS := {&"tissus": &"plier", &"tapis": &"tisser", &"epices": &"peser", &"fruits": &"trier",
	&"dattes": &"peser", &"olives": &"peser", &"menthe": &"trier", &"parfums": &"peser"}
