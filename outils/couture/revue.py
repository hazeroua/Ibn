"""Épreuves Cycles sur processeur. Seules les pièces portées entrent dans la scène."""
import bpy
import sys
import numpy as np
from mathutils import Vector
from math import pi
from pathlib import Path

def teinte(code):
    return (np.array(list(bytes.fromhex(code)))/255.)**2.2

def rubans(h,pieces):
    from cuisson import lisere, CADRES, TAILLE, cadre
    carte=np.zeros((TAILLE,TAILLE,4),'f')
    carte[:,:,3]=1
    for t in pieces:
        if not hasattr(t,'pieces'): continue
        t.uv=np.zeros((len(t.p),2),'f')
        for nom,g in t.pieces.items():
            if nom not in CADRES:continue
            x,y,x1,y1=cadre(h,nom)
            u,v=np.meshgrid(np.linspace(0,1,x1-x),np.linspace(0,1,y1-y))
            motif=lisere(nom,u,v)[:,:,None]*float(h.fiche.get('galon',False))
            carte[y-2:y1+2,x-2:x1+2,:3]=np.pad(motif,((2,2),(2,2),(0,0)),mode='edge')
            t.uv[g,0]=np.linspace(x+.5,x1-.5,g.shape[1])[None,:]/TAILLE
            t.uv[g,1]=np.linspace(y+.5,y1-.5,g.shape[0])[:,None]/TAILLE
    tissu=bpy.data.images.new("Passementerie",TAILLE,TAILLE,float_buffer=True)
    tissu.colorspace_settings.name='Non-Color'
    tissu.pixels.foreach_set(carte.ravel())
    tissu.update()
    return tissu

def objet(nom,p,f,c,ruban=None):
    maille=bpy.data.meshes.new(nom)
    maille.from_pydata(np.stack((p[:,0],-p[:,2],p[:,1]),axis=1).tolist(),[],f.tolist())
    ob=bpy.data.objects.new(nom,maille)
    bpy.context.collection.objects.link(ob)
    maille.polygons.foreach_set('use_smooth',np.ones(len(f),bool))
    col=maille.color_attributes.new(name='Ton',type='FLOAT_COLOR',domain='POINT')
    col.data.foreach_set('color',np.column_stack((c,np.ones(len(p)))).astype('f').ravel())
    mat=bpy.data.materials.new(nom)
    mat.use_nodes=True
    arbre=mat.node_tree
    bs=arbre.nodes.get('Principled BSDF')
    bs.inputs['Roughness'].default_value=.82
    pigment=arbre.nodes.new('ShaderNodeVertexColor')
    pigment.layer_name='Ton'
    if ruban is None:
        arbre.links.new(pigment.outputs[0],bs.inputs['Base Color'])
    else:
        uv,carte,fil=ruban
        maille.uv_layers.new(name='Coupe').data.foreach_set('uv',uv[f.ravel()].ravel())
        texture=arbre.nodes.new('ShaderNodeTexImage')
        texture.image=carte
        mixer=arbre.nodes.new('ShaderNodeMixRGB')
        mixer.inputs[2].default_value=(*fil,1.)
        arbre.links.new(texture.outputs[0],mixer.inputs[0])
        arbre.links.new(pigment.outputs[0],mixer.inputs[1])
        arbre.links.new(mixer.outputs[0],bs.inputs['Base Color'])
        relief=arbre.nodes.new('ShaderNodeBump')
        relief.inputs['Strength'].default_value=.56
        relief.inputs['Distance'].default_value=.001
        fil_fin=arbre.nodes.new('ShaderNodeTexNoise')
        fil_fin.inputs['Scale'].default_value=720.
        fil_fin.inputs['Detail'].default_value=1.2
        repere=arbre.nodes.new('ShaderNodeTexCoord')
        arbre.links.new(repere.outputs['Object'],fil_fin.inputs['Vector'])
        frottis=arbre.nodes.new('ShaderNodeMath')
        frottis.operation='MULTIPLY_ADD'
        arbre.links.new(fil_fin.outputs['Fac'],frottis.inputs[0])
        frottis.inputs[1].default_value=.44
        arbre.links.new(texture.outputs[0],frottis.inputs[2])
        arbre.links.new(frottis.outputs[0],relief.inputs['Height'])
        arbre.links.new(relief.outputs[0],bs.inputs['Normal'])
        bs.inputs['Sheen Weight'].default_value=.092
    maille.materials.append(mat)
    return ob

def rendre(h,d,pieces,sortie,prefixe):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene
    s.render.engine='CYCLES'
    s.cycles.device='CPU'
    s.cycles.samples=3 if "--serie" in sys.argv else 4
    s.cycles.max_bounces=2
    s.cycles.use_denoising=True
    s.render.resolution_percentage=85 if "--serie" in sys.argv else 100
    s.render.image_settings.file_format='PNG'
    s.render.image_settings.color_mode='RGB'
    s.render.use_stamp=False
    s.world=bpy.data.worlds.new('Atelier')
    s.world.color=(.43,.44,.49)
    s.view_settings.view_transform='AgX'
    s.view_settings.look='AgX - Medium High Contrast'
    def lampe(p,force,taille,couleur):
        bpy.ops.object.light_add(type='AREA',location=p)
        ob=bpy.context.object
        ob.rotation_euler=(Vector((0,0,1))-ob.location).to_track_quat('-Z','Y').to_euler()
        ob.data.energy=force
        ob.data.size=taille
        ob.data.color=couleur
    lampe((-2.5,-2.4,3.8),245,2.1,(1,.89,.76))
    lampe((1.3,1.9,2.5),165,1.8,(.85,.88,1))
    bpy.ops.mesh.primitive_plane_add(size=200)
    mat=bpy.data.materials.new('Pierre')
    mat.diffuse_color=(.21,.19,.16,1)
    bpy.context.object.data.materials.append(mat)
    carte=rubans(h,pieces)
    for t in pieces:
        if hasattr(t,'uv'):
            from cuisson import teindre
            teindre(h,t)
            objet('Drap',t.p,t.f,t.couleur,(t.uv,carte,teinte(h.fiche['fil'])))
        else:
            objet('Tissu',t.p,t.f,t.couleur)
    temoin=d['temoin']
    p=np.array(temoin['p'])
    for a,sens in [(9,-1),(33,1)]:
        masque=(p[:,0]*sens>0)&(p[:,1]>.54)&(p[:,1]<1.05)
        # Replier la main du témoin autour du même axe que celui des
        # phalanges dans le jeu. Toute la main suit la rotation d'épaule.
        flexion=np.clip((.791-p[masque,1])/.104,0,1)
        p[masque,0]-=sens*.025*flexion**2
        p[masque,2]*=1-.27*flexion
        p[masque]=p[masque]@h.rot[a].T+h.dec[a]
    objet('Portrait et extrémités',p,np.array(temoin['f']),np.array(temoin['couleur']))
    bpy.ops.object.camera_add()
    cam=s.camera=bpy.context.object
    cam.data.type='ORTHO'
    for nom,angle,champ,y in [('face',0,1.94,.9),('dos',180,1.94,.9),('profil',89,1.94,.9),('col',29,.69,1.375)]:
        a=np.deg2rad(angle)
        haut=660 if nom!='col' else 500
        s.render.resolution_x=448 if nom!='col' else 590
        s.render.resolution_y=haut
        cam.data.ortho_scale=champ
        cam.location=(4*np.sin(a),-4*np.cos(a),y+.26)
        cam.rotation_euler=(Vector((0,0,y))-cam.location).to_track_quat('-Z','Y').to_euler()
        s.render.filepath=str(sortie/(prefixe+'-'+nom+'.png'))
        bpy.ops.render.render(write_still=True)
