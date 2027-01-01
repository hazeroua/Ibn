extends RefCounted
## Données de lieu, en mètres. Centre des solides, ancien repère sonore, lot Three,
## demi-largeur, hauteur, plan d'eau, rayon de coupe, lèvre, lobes, horizon.
const BASSINS := [
	[Vector3(30,12,-14), Vector3(30,12,-14), 16, 2.5, 0.65, 0.40, 0.95, 1.50, 10, 0.24],
	[Vector3(-137,17,3), Vector3(-136.5,17,3), 331, 2.5, 0.45, 0.35, 0.80, 1.40, 8, 0.39],
	[Vector3(68.2,12,57), Vector3(-112,12,-50), 273, 1.05, 0.50, 0.36, 0.385, 0.99, 6, 0.62]
]
const FORMES := [0, 4, 12]
const SOLS := [0.105, 0.025, 0.085]
## Dégager les deux angles du bassin sans rompre l'alignement du jardin.
const CYPRES := {
	Vector3(-134.5,17,5.5): Vector3(-134.5,17,7.15),
	Vector3(-134.5,17,0.5): Vector3(-134.5,17,-1.15)
}
## Les deux triangles horizontaux du masque plein couvrent aussi l'eau.
const COUVERCLES := {331: [23136,23142]}
## Dans l'ordre : près, objets moyens, murs communs au moyen, au loin et à l'ombre.
const DECOUPES_AVANT := [
	[[13137,0,1512,2511,3351],[1146,0,840],[2202,0,1512]],
	[[107631,75021,75111,104436,104673],[15618,15444,15618],[20574,19578,19608]],
	[[59955,9540,12396,18246,20652],[12831,1848,1953],[4878,2490,2826]]
]

## Mêmes triangles de bassin, retrouvés par leur suite de positions.
const DECOUPES := [
	[[13191,0,1512,2547,3387],[1146,0,840],[2214,0,1512]],
	[[123054,89877,89967,119859,120096],[16134,15960,16134],[24234,23112,23142]],
	[[77688,14472,17328,25590,27996],[12663,2286,2391],[6714,3012,3348]]
]
