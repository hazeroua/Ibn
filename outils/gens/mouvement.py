"""Lire une capture BVH et la poser sur un squelette, sans rien corriger.

Chaque os prend l'orientation réelle de l'acteur. Seule différence admise :
la pose de départ. L'acteur est relevé bras en croix, le corps bras en biais ;
on aligne une fois les deux repères, os par os, puis on rejoue.
"""
import math
import numpy as np
from mathutils import Matrix, Quaternion, Vector

# Repère de la capture (Y en haut, face à +Z) vers celui de l'atelier (Z en haut, face à -Y).
CASQUE = 17
AXES = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))


class Capture:
    def __init__(self, fichier):
        lignes = open(fichier, encoding="utf8").read().split("\n")
        self.noms, self.parents, self.ecarts, self.canaux = [], [], [], []
        pile, i = [], 0
        while not lignes[i].startswith("MOTION"):
            m = lignes[i].split()
            i += 1
            if not m:
                continue
            if m[0] in ("ROOT", "JOINT"):
                self.noms.append(m[1])
                self.parents.append(pile[-1] if pile else -1)
                pile.append(len(self.noms) - 1)
                self.ecarts.append(None)
                self.canaux.append([])
            elif m[0] == "End":
                pile.append(None)
            elif m[0] == "OFFSET" and pile[-1] is not None:
                self.ecarts[pile[-1]] = Vector(map(float, m[1:4])) * .01
            elif m[0] == "CHANNELS":
                self.canaux[pile[-1]] = m[2:]
            elif m[0] == "}":
                pile.pop()
        n = int(lignes[i + 1].split()[1])
        self.pas = float(lignes[i + 2].split()[2])
        self.images = np.array([l.split() for l in lignes[i + 3:i + 3 + n]], dtype=float)

    def pose(self, k):
        """Orientations globales et position du bassin, dans le repère de l'atelier."""
        v, o, tout = self.images[k], 0, []
        racine = Vector()
        for j, canaux in enumerate(self.canaux):
            r = Matrix.Identity(3)
            for c in canaux:
                if c.endswith("position"):
                    racine["XYZ".index(c[0])] = v[o] * .01 if j == 0 else racine["XYZ".index(c[0])]
                else:
                    r = r @ Matrix.Rotation(math.radians(v[o]), 3, c[0])
                o += 1
            p = self.parents[j]
            tout.append(tout[p] @ r if p >= 0 else r)
        return ({n: AXES @ m @ AXES.transposed() for n, m in zip(self.noms, tout)}, AXES @ racine)

    def direction(self, de, vers):
        """Direction d'un os dans la pose de relevé, sans rotation."""
        d, j = Vector(), self.noms.index(vers)
        fin = self.noms.index(de)
        while j != fin:
            d += self.ecarts[j]
            j = self.parents[j]
        return (AXES @ d).normalized()


# Os de l'acteur -> os du corps. Troisième terme : aligner la direction du membre.
MEMBRES = []
for a, c in (("Left", "L"), ("Right", "R")):
    MEMBRES += [
        (a + "Collar", ["clavicle." + c, "shoulder01." + c], None),
        (a + "Shoulder", ["upperarm01." + c, "upperarm02." + c], (a + "Shoulder", a + "Elbow", "upperarm01." + c, "lowerarm01." + c)),
        (a + "Elbow", ["lowerarm01." + c, "lowerarm02." + c], (a + "Elbow", a + "Wrist", "lowerarm01." + c, "wrist." + c)),
        (a + "Wrist", ["wrist." + c], (a + "Elbow", a + "Wrist", "lowerarm01." + c, "wrist." + c)),
        (a + "Hip", ["upperleg01." + c, "upperleg02." + c], (a + "Hip", a + "Knee", "upperleg01." + c, "lowerleg01." + c)),
        (a + "Knee", ["lowerleg01." + c, "lowerleg02." + c], (a + "Knee", a + "Ankle", "lowerleg01." + c, "foot." + c)),
        (a + "Ankle", ["foot." + c], None),
    ]
DOS = [("Hips", ["root"]), ("Chest", ["spine05", "spine04"]), ("Chest2", ["spine03"]), ("Chest3", ["spine02"]),
       ("Chest4", ["spine01"]), ("Neck", ["neck01", "neck02", "neck03"]), ("Head", ["head"])]


def poser(capture, armature, debut, nombre, cadence=30, depart=1):
    """Écrire `nombre` images de la capture sur l'armature, à partir de l'image `depart`."""
    os = armature.data.bones
    plan, aligne = {}, {}
    for source, cibles in DOS:
        for c in cibles:
            plan[c] = source
            aligne[c] = Matrix.Identity(3)
    for source, cibles, membre in MEMBRES:
        a = Matrix.Identity(3)
        if membre:
            d = os[membre[3]].head_local - os[membre[2]].head_local
            a = d.normalized().rotation_difference(capture.direction(membre[0], membre[1])).to_matrix()
        for c in cibles:
            plan[c] = source
            aligne[c] = a
    # Le cou du corps penche déjà vers l'avant au repos, celui de la capture est droit.
    d = (os["head"].head_local - os["neck01"].head_local).normalized()
    for c in ("neck01", "neck02", "neck03"):
        aligne[c] = d.rotation_difference(Vector((0, 0, 1))).to_matrix()
    # Le capteur de tête est posé 20 degrés trop bas, le même écart dans toutes les prises.
    aligne["head"] = Matrix.Rotation(math.radians(-CASQUE), 3, "X")
    saut = round(1 / (capture.pas * cadence))
    bassin = os["root"].head_local
    t0, r0 = capture.pose(debut)
    # L'acteur ne regardait pas toujours le même mur : on le tourne face à nous, une fois.
    face = sum((t0[n] @ Vector((0, -1, 0)) for n in ("Hips", "Chest4")), Vector())
    vers = Matrix.Rotation(-math.atan2(face.x, -face.y), 3, "Z")
    jambe = (os["upperleg01.L"].head_local - os["foot.L"].head_local).length
    acteur = sum(capture.ecarts[capture.noms.index(n)].length for n in ("LeftKnee", "LeftAnkle"))
    for b in armature.pose.bones:
        b.rotation_mode = "QUATERNION"
    ordre = [b for b in os if b.name in plan]
    avant = {}
    for i in range(nombre):
        tours, racine = capture.pose(debut + i * saut)
        monde = {}
        for b in os:
            repos = b.matrix_local.to_3x3()
            if b.name in plan:
                monde[b.name] = vers @ tours[plan[b.name]] @ aligne[b.name] @ repos
            elif b.parent:
                p = b.parent
                monde[b.name] = monde[p.name] @ p.matrix_local.to_3x3().transposed() @ repos
            else:
                monde[b.name] = repos
        for b in ordre:
            repos = b.matrix_local.to_3x3()
            if b.parent:
                rp = b.parent.matrix_local.to_3x3()
                local = (rp.transposed() @ repos).transposed() @ monde[b.parent.name].transposed() @ monde[b.name]
            else:
                local = repos.transposed() @ monde[b.name]
            q = local.to_quaternion()
            if b.name in avant and avant[b.name].dot(q) < 0:
                q.negate()
            avant[b.name] = q
            pb = armature.pose.bones[b.name]
            pb.rotation_quaternion = q
            pb.keyframe_insert("rotation_quaternion", frame=depart + i)
        d = vers @ (racine - r0) * (jambe / acteur)
        pb = armature.pose.bones["root"]
        pb.location = os["root"].matrix_local.to_3x3().transposed() @ d
        pb.keyframe_insert("location", frame=depart + i)
    return jambe / acteur


def detendre_doigts(armature, image=1):
    """La capture n'a pas de doigts : main vide au repos, pli croissant vers l'auriculaire."""
    os = armature.data.bones
    for c in "LR":
        travers = (os["finger5-1." + c].head_local - os["finger2-1." + c].head_local).normalized()
        centre = (os["finger3-1." + c].head_local - os["wrist." + c].head_local).normalized()
        paume = centre.cross(travers) * (1 if c == "L" else -1)
        if paume.z > 0:
            paume.negate()
        serre = {}
        for doigt, plis in {2: (12, 17, 9), 3: (16, 20, 11), 4: (19, 23, 12), 5: (21, 25, 13)}.items():
            # Doigts rapprochés : au repos du corps ils sont en éventail.
            nom = f"finger{doigt}-1.{c}"
            d = (os[nom].tail_local - os[nom].head_local).normalized()
            d -= paume * d.dot(paume)
            ecart = math.degrees(d.angle(centre)) * (1 if d.dot(travers) < centre.dot(travers) else -1)
            serre[nom] = (travers, ecart * .7)
            for j, angle in enumerate(plis):
                nom = f"finger{doigt}-{j + 1}.{c}"
                _plier(armature, nom, paume, angle, image, serre.get(nom))
        # Le pouce vient se poser le long de l'index.
        for j, (vers, angle) in enumerate(((travers, 24), ((travers + centre).normalized(), 12), ((travers + centre).normalized(), 8))):
            _plier(armature, f"finger1-{j + 1}.{c}", vers, angle, image)


def _plier(armature, nom, vers, angle, image, cote=None):
    b = armature.data.bones[nom]
    d = (b.tail_local - b.head_local).normalized()
    axe = b.matrix_local.to_3x3().transposed() @ d.cross(vers).normalized()
    pb = armature.pose.bones[nom]
    pb.rotation_mode = "QUATERNION"
    q = Quaternion(axe, math.radians(angle))
    if cote:
        axe = b.matrix_local.to_3x3().transposed() @ d.cross(cote[0]).normalized()
        q = Quaternion(axe, math.radians(cote[1])) @ q
    pb.rotation_quaternion = q
    pb.keyframe_insert("rotation_quaternion", frame=image)
