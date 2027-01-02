"""Mesurer un geste avant de le montrer : blender -b action.blend -P controle.py -- action

Ce que l'œil refuse, en chiffres : tête tordue, corps qui flotte ou s'enfonce, pied qui glisse, geste saccadé.
"""
import math
import sys

import bpy
from mathutils import Vector

action = sys.argv[sys.argv.index("--") + 1]
scene, o = bpy.context.scene, bpy.data.objects["Os"]
b, repos = o.pose.bones, o.data.bones
DEBUT = 85
PIEDS = [f"{n}.{c}" for c in "LR" for n in ("foot", "toe1-2", "toe3-3")]
suivis = ["head", "root", "wrist.L", "wrist.R", "lowerleg01.L", "lowerleg01.R", *PIEDS]
images, penche, tourne = [], [], []
for i in range(DEBUT, scene.frame_end + 1):
    scene.frame_set(i)
    images.append({n: o.matrix_world @ b[n].head for n in suivis})
    def tour(n):
        return b[n].matrix.to_3x3() @ repos[n].matrix_local.to_3x3().transposed()
    t = tour("spine01").transposed() @ tour("head")
    haut, face = t @ Vector((0, 0, 1)), t @ Vector((0, -1, 0))
    penche.append(abs(math.degrees(math.atan2(haut.x, haut.z))))
    tourne.append(abs(math.degrees(math.atan2(face.x, -face.y))))
reel = []
for i in range(DEBUT, scene.frame_end + 1, 4):
    scene.frame_set(i)
    g = bpy.context.evaluated_depsgraph_get()
    m = bpy.data.objects["Corps"].evaluated_get(g)
    v = m.to_mesh().vertices
    z = [0.0] * (3 * len(v))
    v.foreach_get("co", z)
    reel.append((min(z[2::3]) + m.matrix_world.translation.z, i))
bas = [min([p[n].z - repos[n].head_local.z for n in PIEDS] + [p["lowerleg01." + c].z - .055 for c in "LR"]) for p in images]
glisse = (0, 0)
for i, (p, q) in enumerate(zip(images, images[1:])):
    for c in "LR":
        n = "toe3-3." + c
        pose = all(x[n].z < .035 and x["foot." + c].z - repos["foot." + c].head_local.z < .02 for x in images[max(0, i - 2):i + 4])
        if pose:  # semelle entière au sol : elle ne doit plus bouger
            glisse = max(glisse, ((q[n] - p[n]).xy.length * 30, i))
secousse = max(((r[n] - 2 * q[n] + p[n]).length * 900, n, i) for i, (p, q, r) in enumerate(zip(images, images[1:], images[2:])) for n in ("head", "root", "wrist.L", "wrist.R"))
ecarts = []
for i, p in enumerate(images):
    x = (b["upperleg01.L"].bone.head_local - b["upperleg01.R"].bone.head_local)
    if all(p["foot." + c].z - repos["foot." + c].head_local.z < .03 for c in "LR"):
        ecarts.append(((p["foot.L"] - p["foot.R"]).xy.length * 100, i))
serre = min(ecarts or [(99, 0)])
mesures = {
    "pieds serrés": (-serre[0], -11, f"cm@{serre[1]}"),
    "tête penchée": (max(penche), 24, "°"), "tête tournée": (max(tourne), 55, "°"),
    "flotte": (0 if action == "sauter" else max(reel)[0] * 100, 2.5, f"cm@{max(reel)[1]}"), "enfoncé": (-min(reel)[0] * 100, 3.5, f"cm@{min(reel)[1]}"),
    "pied glisse": (glisse[0], .6, f"m/s@{glisse[1]}"), "secousse": (secousse[0], 150 if action == "sauter" else 45, "m/s² " + secousse[1] + " " + str(secousse[2])),
}
print("CONTROLE", action, "|", " | ".join(f"{'REFUS ' if v > s else ''}{k} {v:.1f}{u}" for k, (v, s, u) in mesures.items()))
