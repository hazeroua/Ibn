"""Contrôle des faces visibles dans Blender sans lancer de deuxième Godot."""
import sys
import os
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
sys.dont_write_bytecode=True
from formes import (bpy,Vector,np,mat,scene,cam,dossier,json,ville,lire,
                    ajouter,piece,vider,radians,modele,prefixe)
from mathutils import Matrix

etape=os.environ.get('ETAPE','controle')
sortie=Path(os.environ['VUES'])
vues=json.loads((dossier.parent/'lieux/volumes_tunis.json').read_text())
liaisons=json.loads((dossier/(prefixe+'liaisons.json')).read_text())['changements']
scene.cycles.samples=3
scene.view_settings.exposure=.8
scene.render.image_settings.file_format='JPEG'
scene.render.image_settings.quality=95
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.42,.61,.89,1.)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.82
# Seuls les rayons de caméra traversent les dos. L'ombre garde les deux faces.
def culot(m):
    arbre=m.node_tree
    def noeud(n):return arbre.nodes.new("ShaderNode"+n)
    mix=noeud("MixShader")
    produit=noeud("Math")
    produit.operation='MULTIPLY'
    l=arbre.links.new
    l(noeud("NewGeometry").outputs['Backfacing'],produit.inputs[0])
    l(noeud("LightPath").outputs[0],produit.inputs[1])
    l(produit.outputs[0],mix.inputs[0])
    l(arbre.nodes.get('Principled BSDF').outputs[0],mix.inputs[1])
    l(noeud("BsdfTransparent").outputs[0],mix.inputs[2])
    l(mix.outputs[0],arbre.nodes.get('Material Output').inputs[0])
culot(mat)
scene.cycles.transparent_max_bounces=24
def situer(cible,recul,angle,numero,aspect):
    vider()
    cam.location=Vector(cible)+Vector(recul)
    axe=Vector(recul).normalized()
    droite=Vector((0,1,0)).cross(axe).normalized()
    cam.rotation_euler=Matrix((droite,axe.cross(droite),axe)).transposed().to_euler()
    scene.render.resolution_y=int(os.environ.get("DETAIL","620"))
    scene.render.resolution_x=round(scene.render.resolution_y*aspect)
    cam.data.sensor_fit="AUTO"
    cam.data.angle=radians(angle)
    x,y,z=cible
    sol=ville["sol"]
    def proche(X,Z,rayon):
        return (X-x)**2+(Z-z)**2 < rayon**2
    ajouter(np.array([[x-40,sol,z-40],[x+40,sol,z-40],[x+40,sol,z+40],[x-40,sol,z+40]]),
            np.array([[0,2,1],[0,3,2]]),np.full((4,3),[.42,.31,.22]))
    for indice,m in enumerate(ville['morceaux'],1):
        if m['genre'] not in ('bati','toile') or not m['pres']:
            continue
        f=m['pres']
        if not proche(m['x'],m['z'],45):continue
        p=lire(f['pos'],3)+[m['x'],sol,m['z']]
        if np.linalg.norm(p-cible,axis=1).min()>(36 if numero in (2,3) else 13):continue
        liaison=liaisons.get('Quartiers/pres_'+str(indice),{}).get('0',{})
        piece(f,[m['x'],sol,m['z']],liaison=liaison)
    for d in ville['decors']:
        if d['pres'] and d['genre']=='decor' and proche(d['x'],d['z'],18):
            piece(d['f'],[d['x'],d['y'],d['z']])
    for s in ville["series"]:
        if s["loin"]:continue
        for lot in s['lots']:
            for t in lire(lot['places'],20):
                if proche(lot['x']+t[3],lot['z']+t[11],16):
                    piece(s['forme'],[lot['x'],sol,lot['z']],t)
    scene.render.filepath=str(sortie/f"{etape}-{numero}.jpg")
    bpy.ops.render.render(write_still=True)

for v in vues['vues']:
    if '--' not in sys.argv or str(v[3]) in sys.argv[sys.argv.index('--')+1:]:
        situer(*v)
