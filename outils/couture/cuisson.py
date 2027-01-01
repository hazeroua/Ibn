"""Cuisson par coordonnées de coupe communes au grand et au petit maillage.
RG : écart de normale dans le plan tangent. B : visibilité. A : liseré et broderie.
"""
import numpy as np
from mathutils import Vector
from toile import unite, normales, obstacle
from dessus import enveloppe
from revue import teinte

TAILLE=1024
CADRES={
    'devant':(4,4,284,565), 'dos':(292,4,572,565),
    'droite':(4,575,193,840),'gauche':(201,575,390,840),
    'manteau':(580,4,1019,610),'capuchon':(580,618,813,845),
    'revers_g':(399,575,570,736),'revers_d':(399,744,570,904),
    'voile':(580,4,1019,610),'foulard':(580,618,1019,903),
    'pan_g':(4,851,384,1018),'pan_d':(585,798,1018,1018),
    'bavette':(580,4,1019,761),'gilet_dos':(580,4,1019,411),
    'gilet_d':(580,419,794,785),'gilet_g':(802,419,1019,785)
}

def cadre(h,nom):
    # Le capuchon et le seroual peuvent être portés ensemble. Réserver
    # au pantalon le rectangle libre normalement occupé par les revers.
    if nom=='pan_d' and h.fiche['port']=='capuchon':
        return (399,790,570,1018)
    if h.fiche['port']=='ouvert' and 'seroual' in h.fiche:
        if nom=='pan_d': return (395,918,764,1019)
        if nom=='pan_g': return (4,918,383,1019)
    return CADRES[nom]

def tangent(p,n):
    d=np.gradient(p,axis=1)
    return unite(d-(d*n).sum(2,keepdims=True)*n)

def ombre(bvh,p,n):
    # Hémisphère stratifié et portée courte pour ne pas cuire une lumière fixe.
    tau=np.pi*(3-np.sqrt(5))
    u=np.arange(12)
    z=np.sqrt((u+.5)/len(u))
    x=np.sqrt(1-z*z)*np.cos(tau*u)
    y=np.sqrt(1-z*z)*np.sin(tau*u)
    a=unite(np.cross(n,np.where(abs(n[:,1:2])<.9,[0,1,0],[1,0,0])))
    b=np.cross(n,a)
    direction=a[:,None]*x[None,:,None]+b[:,None]*y[None,:,None]+n[:,None]*z[None,:,None]
    occlusion=np.zeros(len(p))
    for j,(origine,rayons) in enumerate(zip(p+n*.0018,direction)):
        o=Vector(origine)
        for v in rayons:
            _,_,_,distance=bvh.ray_cast(o,v,.112)
            if distance is not None:
                occlusion[j]+=1-distance/.112
    return np.clip(1-occlusion*.065,.36,1)

def echantillon(a,x,y):
    # Échantillonnage bilinéaire des valeurs fournies aux nœuds de la grille.
    i=np.minimum(x.astype(int),a.shape[1]-2)
    j=np.minimum(y.astype(int),a.shape[0]-2)
    s=(x-i)[:,:,None]
    t=(y-j)[:,:,None]
    return (a[j,i]*(1-s)+a[j,i+1]*s)*(1-t)+(a[j+1,i]*(1-s)+a[j+1,i+1]*s)*t

def lisere(nom,u,v):
    # Motif tissé en losanges, pris entre deux fines chaînettes.
    l=np.zeros_like(u)
    e=np.zeros_like(u)
    if nom=='manteau':
        distance=(1-v)*1.12
        fil=u*1.41
    elif nom=='voile':
        e=np.maximum(0,(np.abs(u-.5)-.497)*250)
        distance=np.minimum((1-v)*1.16,np.minimum(u,1-u)*.84)
        fil=np.where((1-v)<np.minimum(u,1-u),u*.84,v*1.16)
    elif nom in ('revers_g','revers_d'):
        distance=np.minimum((1-v)*1.12,u*(.33+.36*v))
        fil=np.where((1-v)*1.12<u*(.19+.45*v),u*.62,v*1.12)
    elif nom in ('pan_g','pan_d'):
        return np.where((v>.957)&(v<.969),.39,0.)
    elif nom in ('foulard','pan'):
        distance=np.minimum((1-v)*.216,u*.24)
        fil=np.where((1-v)<u,u*.24,v*.216)
    elif nom=='capuchon':
        distance=v*.33
        fil=u*.42
    else:
        distance=(1-v)*(.534 if nom in ('gauche','droite') else 1.4)
        fil=u*(.32 if nom in ('gauche','droite') else .81)
    phase=np.abs(((fil/.018)%1)-.5)
    motif=np.abs(phase+np.abs(distance-.017)/.017-.5)
    l+=np.where(distance<.032,.22,0)
    l+=np.where((distance>.008)&(distance<.026)&(motif<.127),.56,0)
    l+=np.where((abs(distance-.005)<.0017)|(abs(distance-.029)<.0017),.64,0)
    l+=np.where((abs(distance-.036)<.0013)&((fil%.007)<.004),.53,0)
    if nom=='voile':
        # Deux rangs de piqûres fines sur le bord rabattu autour du portrait.
        retour=.742*v
        l+=np.where(retour<.015,.23,0)
        l+=np.where((abs(retour-.012)<.0013)|(abs(retour-.003)<.0014),.52,0)
    return np.clip(l+e*.17,0,1)

def teindre(h,t):
    # Le pied des plis ramasse la poussière. L'usure est fixée au patron,
    # donc aux mêmes points aux quatre distances et quelle que soit la pose.
    from toile import doux
    base=teinte(h.fiche[getattr(t,'teinte','laine')])
    t.couleur=np.tile(base,(len(t.p),1))
    for nom,g in t.pieces.items():
        p=t.p[g]
        x,y,z=p.transpose(2,0,1)
        u,v=np.meshgrid(np.linspace(0,1,g.shape[1]),np.linspace(0,1,len(g)))
        grain=(np.sin(x*45+z*28+y*15)+np.cos(z*66+y*31-x*8)+np.cos(x*113+y*137+z*77))/3
        variation=.11*grain+.041*np.sin(71*u+2*v)+.036*np.sin(45*v+u*7)
        haut=np.linalg.norm(np.gradient(t.no[g],axis=1),axis=2)
        usure=.047*haut+.12*doux((v-.93)/.07)
        if nom in ('devant','dos'):
            usure+=.086*np.exp(-((y-h.taille)/.052)**2)
        poussiere=np.zeros_like(y)
        if nom in ('manteau','devant','dos','revers_d','revers_g','pan_g','pan_d'):
            terre=doux((.346-y+.116*grain+.049*np.sin(21*u))/.193)
            poussiere=terre*(.168+.11*grain+.032*np.sin(139*u))
        if not h.fiche.get('galon'):
            # L'ourlet porte sa propre ombre, dans le bain du vêtement.
            usure-=doux((v-.95)/.05)*(.29-.096*grain)
            if nom in ('devant','dos','gilet_d','gilet_g','voile'):
                usure-=.143*doux((.04-v)/.04)
        c=base*(1+variation+usure)[:,:,None]
        t.couleur[g]=c*(1-poussiere[:,:,None])+teinte("9e805d")*poussiere[:,:,None]
    t.couleur=np.clip(t.couleur,.003,.98)

def cuire(h,pieces,fichier):
    bvh=enveloppe(pieces)
    carte=np.zeros((TAILLE,TAILLE,4),'f')
    carte[:]=[.5,.5,1,0]
    for t in pieces:
        t.ao=ombre(bvh,t.p,t.no)
        if not hasattr(t,'pieces'): continue
        teindre(h,t)
        for nom,g in t.pieces.items():
            if nom not in CADRES:continue
            x0,y0,x1,y1=cadre(h,nom)
            axe,haut=x1-x0,y1-y0
            u,v=np.meshgrid(np.linspace(0,1,axe),np.linspace(0,1,haut))
            y=v*(g.shape[0]-1)
            x=u*(g.shape[1]-1)
            ix,iy=choisir(nom,g,0,h)
            n=unite(echantillon(t.no[g],x,y))
            champ=echantillon(t.ao[g,None],x,y)
            # Direction de la normale effectivement interpolée par la version jeu.
            gx=np.interp(x,ix,np.arange(len(ix)))
            gy=np.interp(y,iy,np.arange(len(iy)))
            petite=g[iy][:,ix]
            tangent_g=tangent(t.p[petite],t.no[petite])
            na=unite(echantillon(t.no[petite],gx,gy))
            tx=unite(echantillon(tangent_g,gx,gy))
            ty=unite(np.cross(na,tx))
            relief=np.stack(((n*tx).sum(2),(n*ty).sum(2)),2)
            piqure=lisere(nom,u,v)
            if not h.fiche.get('galon'):
                # Rentré cousu, sans broderie. Garder la piqûre en relief.
                piqure=np.exp(-((v-.982)/.005)**2)*.34
                champ*=1-.09*piqure[:,:,None]
            if nom in ('droite','gauche','devant','dos'):
                manche=nom in ('droite','gauche')
                centre=.47 if manche else 18./(len(g)-1)-.059
                a=v-centre+.029*np.sin(7*u+v*6)
                pince=np.exp(-(a/(.142 if manche else .061))**2)
                phase=(118 if manche else 171)*a+3.1*np.sin(9*u+v*20)
                ride=(.084*np.sin(phase)+.042*np.cos(phase*1.72))*pince
                relief[:,:,1]+=ride
                relief[:,:,0]+=.36*ride*np.cos(7*u+v*6)
                champ*=1-.084*pince[:,:,None]*np.maximum(np.cos(phase),0)[:,:,None]
            # Le cordon fait saillie et la couture creuse le retour.
            dy,dx=np.gradient(piqure)
            relief[:,:,0]-=dx*.47
            relief[:,:,1]+=dy*.47
            r=np.dstack((.5+.5*relief,champ,piqure if h.fiche.get('galon') else piqure*0))
            carte[y0-3:y1+3,x0-3:x1+3]=np.pad(r,((3,3),(3,3),(0,0)),mode='edge')
    np.uint8(np.clip(carte,0,1)*255+.5).tofile(fichier)

def choisir(nom,g,niveau,h):
    def ech(n,pas,ancres=()):
        rep=sorted(set([0,*ancres,n-1]))
        return np.unique(np.concatenate([np.linspace(a,b,max(2,1+round((b-a)/pas))).round().astype(int)
                                  for a,b in zip(rep,rep[1:])]))
    y,x=g.shape
    px=[2,3,5,8][niveau]
    py=[2.6,4.7,7,12][niveau]
    # Les portraits très détaillés et le vêtement à bandoulière réservent
    # quelques rangées aux accessoires en espaçant les points du droit-fil.
    if niveau==0 and (len(h.temoin['f'])>7560 or h.fiche['port'] in ('cavalier','rejete','capuchon','gilet')):
        py=4.2 if h.fiche["port"]!="capuchon" else 4.65
    if niveau==0 and h.fiche.get('second') and h.fiche['port']=='ouvert':
        py=4.4
        px=2.44
    if nom in ('devant','dos'):
        ix=ech(x,px,[12,18,24])
        iy=np.r_[ech(9,px),ech(y-10,py,[5,6,7,8,9] if niveau<2 else [8])+10]
        return ix,iy
    if nom in ('gauche','droite'):
        ix=np.r_[ech(9,px),10,12+ech(9,px)]
        return ix,ech(y,py,[10,11,12,13,14,15,23] if niveau==0 else [13])
    if nom.startswith('gousset'):
        return np.array([0,2]),np.array([0,2])
    if nom in ('pan_g','pan_d'):
        return ech(x,px,[12]),ech(y,py,[22,24,25] if niveau==0 else [24])
    if nom.startswith('gilet') and niveau<2:
        return ech(x,px),ech(y,3.8 if niveau==0 else 5.2,[1,3,7,15])
    if nom=='foulard':
        return ech(x,1.5 if niveau==0 else px),ech(y,py,[y-2] if niveau==0 else [])
    if nom=='voile':
        # Les arches du front, du sommet et de la nuque restent dans la coupe
        # lointaine. Aucun triangle ne doit former une corde à travers la tête.
        arc=range(16,33) if niveau==0 else [16,20,24,28,32]
        return ech(x,px,arc),ech(y,py,[2,6,12,17])
    if nom=='manteau':
        return ech(x,px,[14,26]),ech(y,[3,5,8,13][niveau],[5,7,12,17])
    if nom.startswith('revers'):
        return ech(x,px),ech(y,[3,5,8,13][niveau],[5,7,12,17])
    if nom=='doublure' and niveau==0:
        # La doublure cachée entre capuchon et dos reste raccordée tout
        # autour, avec un jeu de plis moins dense sur les rangées du milieu.
        return ech(x,px),ech(y,6.1,[2,5])
    if nom in ('capuchon','doublure'):
        return ech(x,px),ech(y,py,[2,5])
    return ech(x,px),ech(y,py)

def carre(g,inverse):
    a,b,c,d=[v.ravel() for v in (g[:-1,:-1],g[:-1,1:],g[1:,:-1],g[1:,1:])]
    f=np.vstack((np.stack((a,c,b),1),np.stack((c,d,b),1)))
    return f[:,::-1] if inverse else f

def construire(h,pieces,niveau,fichier):
    # L'atlas est identique aux quatre distances. Pas de peau cachée.
    tableaux=[]
    faces=[]
    debut=0
    def morceau(t,g,nom,c,uv,inverse,bord=False):
        nonlocal debut
        tang=tangent(t.base[g],t.normale[g])
        ids=g.ravel()
        n=len(ids)
        decalage=np.zeros((n,3))
        if bord:
            # Deux lèvres et retour du poignet à l'intérieur de la manche.
            manche=nom in ('gauche','droite')
            rayon=np.array([0.,-.0055,-.0085]) if manche else np.array([0.,-.0035])
            decalage=np.tile(rayon,len(g))[:,None]*t.normale[ids]
            if manche:
                decalage[2::3,1]+=.019
        # Aux deux dernières distances, les cordes du maillage simplifié
        # rentrent un peu dans l'épaule. Conserver la marge de la couche haute.
        if niveau>=2 and nom in ('revers_d','revers_g','voile','foulard'):
            decalage=t.normale[ids]*.008*(niveau-1)
        colonnes=[t.base[ids]+decalage,t.normale[ids],tang.reshape(-1,3),uv.reshape(-1,2),c.reshape(-1,3),
                  t.ao[ids,None],t.os[ids],t.poids[ids]]
        for p,no in t.formes:
            colonnes.extend([p[ids]+decalage,no[ids]])
        tableaux.append(np.column_stack(colonnes))
        faces.append(carre(np.arange(n).reshape(g.shape)+debut,inverse))
        debut+=n
    for t in pieces:
        if not hasattr(t,'pieces'):
            for nom,g in t.groupes:
                if niveau>=2 and nom in ('broderie','brin'):continue
                if niveau>=3 and nom in ('noeud','plastron'):continue
                pas=[2,2,3,5][niveau] if nom=='ceinture' else [1,2,3,5][niveau]
                y=(np.unique(np.r_[np.arange(0,len(g),pas),len(g)-1]))
                if nom in ('col','ceinture'):
                    y=np.r_[y,0]
                x=np.unique(np.r_[np.arange(0,g.shape[1],1 if niveau==0 else 2),g.shape[1]-1])
                if nom=='sangle' and niveau==0:
                    y=y[::2]
                    x=x[::2]
                if nom=='noeud' and niveau==0:
                    y=y[::2]
                if nom.startswith('chausson'):
                    y=np.array([0,2,3,4,5,6,7,8,9,10] if niveau==0 else [0,2,4,6,9,10])
                    if len(g)>11:
                        y=np.r_[np.arange(0,len(g)-11,1 if niveau==0 else 2),y+len(g)-11]
                    x=np.arange(0,13,[1,2,3,3][niveau])
                a=g[y][:,x]
                morceau(t,a,nom,t.couleur[a],np.zeros(a.shape+(2,)),True)
            continue
        for nom,g in t.pieces.items():
            if nom=='doublure' and (niveau>0 or h.fiche['port']=='cavalier'):continue
            ix,iy=choisir(nom,g,niveau,h)
            a=g[iy][:,ix]
            inverse=nom in ('dos','droite','gousset_droite','manteau','capuchon','revers_g','voile','pan_d','gilet_dos','gilet_g')
            uv=np.zeros(a.shape+(2,))
            if nom in CADRES:
                x,y,x1,y1=cadre(h,nom)
                uv[:,:,0]=(x+.5+ix[None,:]*(x1-x-1)/(g.shape[1]-1))/TAILLE
                uv[:,:,1]=(y+.5+iy[:,None]*(y1-y-1)/(g.shape[0]-1))/TAILLE
            morceau(t,a,nom,t.couleur[a],uv,inverse)
            if niveau==0 and nom in ('devant','dos','gauche','droite','manteau','revers_g','revers_d','voile','foulard'):
                l=a[-1]
                repli=np.stack([l,l,l] if nom in ('gauche','droite') else [l,l],axis=1)
                morceau(t,repli,nom,t.couleur[repli]*.52,np.zeros(repli.shape+(2,)),False,True)
    p=np.vstack(tableaux)
    f=np.vstack(faces)
    assert np.isfinite(p).all() and abs(p).max()<80 and p.shape[1]==(47 if h.fiche["corps"] in ("heros","forgeron","lettre") else 41)
    with open(fichier,'wb') as fd:
        np.uint32([len(p),len(f)]).tofile(fd)
        p.astype('<f4').tofile(fd)
        f.astype('<i4').tofile(fd)
    print('Étoffe',niveau,len(f),'triangles',flush=True)
