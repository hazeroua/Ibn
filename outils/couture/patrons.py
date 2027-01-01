"""Pièces à plat, embu, emmanchures et goussets. Les repères de montage
ne sont que la position initiale des pièces avant la mise sous pesanteur."""
import numpy as np
from toile import Toile, doux, ligne, unite, obstacle, normales

def grille(u,v):
    return np.stack(np.broadcast_arrays(u,v),axis=-1)

def tunique(h):
    t=Toile()
    # Longueur en plus au-dessus de la ceinture pour le blousant.
    col=.082 if h.femme else .093
    ample=h.fiche['largeur']
    ceint=h.taille
    bout=h.fiche.get("ourlet",.132 if h.femme else .146)
    noue=h.fiche.get("ceint",True)
    anneaux=18
    emmanchure=10
    n=36
    u=np.linspace(-1,1,n+1)
    j=np.arange(63)[:,None]
    y=np.interp(j,[0,10,anneaux,62],[1.476,1.255,ceint,bout])
    hauteur=1.476-y+(.063 if noue else .025)*np.minimum(1,j/anneaux)
    # Les deux quilles biaisées partent sous l'aisselle et ouvrent la foulée.
    bas=np.maximum(0,(j-18)/44)
    largeur=ample+(h.fiche['bas']-ample)*bas+.032*doux((j-7)/9)*doux((32-j)/14)
    bord=np.abs(u)
    e=h.repos[33,0]
    for s,nom in [(1,'devant'),(-1,'dos')]:
        vout=doux((bord-.33)/.67)
        trou=np.sqrt(np.clip(1-(u*3)**2,0,1))
        retomb=.026*vout+(.034 if s>0 else .018)*trou
        patron=grille(u*largeur*.5,hauteur+retomb*doux(1-j/9))
        # Pli de montage le long des côtés. Les deux lèvres se rejoignent ensuite.
        cx=np.sin(u*1.52)
        cz=np.cos(u*1.52)
        x=cx*(.184+bas*.112-.02*h.femme)
        z=s*cz*(.17+bas*.04-.024*h.femme)+.034*(1-bas)
        a=doux(1-j/10)
        x=x*(1-a)+u*(e+.047)*a
        z=z*(1-a)+(-.008+s*trou*(.094 if s>0 else .088))*a
        z+=s*.089*bord**4*np.sin(np.pi*np.minimum(1,j/10))
        x-=.036*u*bord**4*(1-a)*doux(1-(j-10)/7)
        z+=s*.019*np.sin(10*u+1.65*j)*doux((j-10)/5)*doux((19-j)/2)
        # Replier le surplus du bas en accordéon au bâtissage, sans y fixer les plis.
        pli=np.interp(u,[-1,-.84,-.7,-.56,-.44,-.36,-.22,-.07,.04,.16,.29,.42,.56,.67,.81,1],
                       [0,-1,.3,-1,.66,-.16,.33,-.94,.52,-.72,.8,-1,.47,-.6,.59,0])
        z+=s*pli*(.026+.045*bas)*doux((j-10)/9)
        q=np.stack([x,y-retomb*a,z],axis=-1)
        g=t.piece(nom,patron,q,s<0)
        t.epingler(g[0,12:25],q[0,12:25],.57)
        # Le ruban tire sur la ligne de taille, au contact du tronc.
        lien=h.ceinture(u/4 if s==1 else .5-u/4)
        lien[:,1]+=.008*u-.009*(s>0)*cz
        if noue: t.epingler(g[anneaux],lien,.88)
        t.ourlets.append(g[-1])
    av,ar=t.pieces['devant'],t.pieces['dos']
    for s,c,nom in [(1,-1,'droite'),(-1,0,'gauche')]:
        b=np.arange(6,19)*s+18
        t.coudre(av[0,b],ar[0,b])
        # Une couture d'épaule est en appui sur la clavicule. Relever son
        # altitude sur la surface, sans laisser l'embu repousser l'encolure.
        place=np.array([t.p[i] for i in av[0,b]])
        for i,(x,y0,z) in enumerate(place):
            v,_,_,_=h.bvh.ray_cast((x,1.52,z),(0,-1,0),.128)
            if v:
                place[i,1]=min(1.47,v.y+.007)
            else:
                place[i,1]=min(y0,1.429)
        t.epingler(av[0,b[1:]],place[1:],.29)
        t.epingler(ar[0,b[1:]],place[1:],.29)
        # Petit carré de dessous de bras monté en losange.
        r=0
        t.coudre(av[emmanchure+r:,c],ar[emmanchure+r:,c])
        v=np.arange(25)[:,None]/24
        u2=np.arange(21)/20
        angle=2*np.pi*u2
        largeur_manche=np.interp(v,[0,.15,.65,1],[.47,.439,.389,.325])-.039*h.femme
        avance=np.interp(v,[0,.52,1],[0,.281,.558])
        tete=(1-np.cos(angle))*.081*doux(1-v/.32)
        patron=grille(u2*largeur_manche,avance+tete)
        cp=np.stack([h.rot[i]@h.repos[i]+h.dec[i] for i in [33,34,36] if s==1] or
                    [h.rot[i]@h.repos[i]+h.dec[i] for i in [9,10,12]])
        base=ligne([[0,.53,1],*cp.T],v.flatten())[:,None,:]
        rayon=largeur_manche/6.28
        q=base+np.stack([s*rayon*np.cos(angle),.33*rayon*np.cos(angle)+.013+0*avance,rayon*np.sin(angle)],axis=2)
        q[:,:,1]+=.055*doux(1-v/.32)*np.cos(angle)
        m=t.piece(nom,patron,q,s>0)
        t.coudre(m[:,0],m[:,-1])
        t.coudre(m[0,:9],av[:9,c])
        t.coudre(m[0,12:],ar[8::-1,c])
        # Quatre arêtes : manches, puis devant et dos.
        l=np.arange(3)/2
        carre=grille(.047*l,.047*l[:,None])
        appui=np.array([s*(e+.006),1.236,.008])
        coin=appui+np.stack([s*.042*(1-l-l[:,None]),.082*(1-l-l[:,None]),.07*(l-l[:,None])],2)
        g=t.piece('gousset_'+nom,carre,coin,s>0)
        t.coudre(g[0],av[8:11,c])
        t.coudre(g[:,-1],ar[10:7:-1,c])
        t.coudre(g[:,0],m[0,8:11])
        t.coudre(g[-1],m[0,10:13])

        t.ourlets.append(m[-1])
        # Les poignets restent au-dessus de la main fermée.
        t.epingler(m[-1],q[-1],.38)
    t.unir()
    a0,b0,l0=[],[],[]
    for g in [av,ar]:
        for row in range(anneaux+1,len(g)):
            a0.extend(t.carte[g[anneaux]])
            b0.extend(t.carte[g[row]])
            l0.extend(np.full(len(g[row]),1.018*(ceint-y[row,0])))
    t.droit=np.array(a0),np.array(b0),np.array(l0)
    # Répartir le bas sur les deux jambes sans prendre un pli entre les tibias.
    lignes=t.carte[np.stack((av[31:,4:-4],ar[31:,4:-4]))]
    def tibias(q):
        q[lignes[0],2]=np.maximum(q[lignes[0],2],.085)
        q[lignes[1],2]=np.minimum(q[lignes[1],2],-.093)
    t.detendre(h.bvh,pas=267,appui=tibias)
    # Rabattre les petits excès enfermés dans la ceinture.
    for g in [av,ar]:
        for row in ([17,19] if noue else []):
            t.p[g[row],::2]=.34*t.p[g[row],::2]+.66*t.p[g[18],::2]
    t.q=t.reunir(t.p)
    # Repassage léger des fronces en bout de manche et des coutures d'épaule.
    from toile import lisser
    lisser(t,2)
    # Reprendre à la vapeur les plis dont la laine a gardé la mémoire
    # au défroissage. Leurs axes suivent le droit-fil dévié par la traction.
    reprendre(t,h,noue)
    return t

def reprendre(t,h,noue):
    for nom,s in [('devant',1),('dos',-1)]:
        g=t.pieces[nom]
        u=np.linspace(-1,1,g.shape[1])
        v=np.arange(len(g))[:,None]
        a=np.maximum((v-18)/44,0)
        q=t.p[g].copy()
        n=unite((q-[0,0,.019])*[1,0,1])
        pli=np.zeros_like(q[:,:,0])
        for axe,amplitude,biais,largeur in [
            (-.81,.046,-.06,.08),(-.58,.05,.058,.094),(-.28,.032,-.09,.076),
            (.11,.023,.052,.082),(.41,.058,-.053,.091),(.7,.044,.127,.089)]:
            x=(u-axe-biais*a-.02*np.sin(a*6+axe*12))/largeur
            pli+=amplitude*(np.exp(-x*x)-.79*np.exp(-.69*(x+1.23)**2))
        r=doux(a*4)
        pli*=r*(.45+.57*a)
        if noue:
            e=18-v
            pli+=(.022*np.sin(e*1.52+u*5)+.011*np.sin(2.6*e-3*u))*doux(e/2)*doux((8-e)/4)
            # Petit surplomb de tissu au-dessus du lien.
            pli+=.016*np.exp(-((e-1.82)/1.01)**2)
            pli+=.014*np.cos(23*u+v*.45)*doux(-e/2)*doux((e+12)/8)
            q[:,:,1]-=.018*np.exp(-((e-2.2)/1.2)**2)*(1+.36*u)
        pli+=.018*np.sin(1.72*v+5*abs(u))*doux((abs(u)-.43)/.41)*doux((v-5)/4)*doux((14-v)/3)
        q+=n*(pli+.018*a**2)[:,:,None]
        q[:,:,1]+=a**3*(.008*np.sin(8*u+.2)+.012*np.cos(16*u+1)-.22*pli)
        if 'seroual' in h.fiche:
            # L'aisance des tuniques laisse passer l'épaisseur des braies
            # à l'avant de la cuisse, jusque dans un grand pas.
            jeu=doux(a*2.7)*doux((1-abs(u))/.26)
            q[:,:,2]+=s*jeu*.022
            q[:,:,0]*=1+.042*doux(1.7*a)
        # Éviter les pointes aux raccords de biais, le pli s'arrondit au fer.
        cote=doux((abs(u)-.74)/.26)
        q[:,:,0]-=np.sign(u)*cote*(.026*a**2+.027*np.exp(-((v-15.5)/2.3)**2))
        # Ménager de larges plages calmes entre les godets et arrondir
        # leur contact avec les coutures latérales après réduction.
        for _ in range(2):
            reprise=(.14+.15*doux((abs(u)-.49)/.32))*doux((v-20)/16)
            q[:,1:-1]+=reprise[:,1:-1,None]*(q[:,2:]+q[:,:-2]-2*q[:,1:-1])
        t.p[g]=q
    for nom,sg in [('gauche',-1),('droite',1)]:
        g=t.pieces[nom]
        u=np.linspace(0,2*np.pi,g.shape[1])
        v=np.arange(len(g))[:,None]
        d=v-12.4+1.41*np.cos(u+.31*sg)
        interieur=.22+.78*(.5-.5*np.cos(u+.85))
        plis=(.015*np.cos(d*1.72)+.008*np.sin(d*1.12))*np.exp(-.065*d*d)*interieur
        plis+=.009*np.sin(v*1.7+1.3*np.sin(u))*np.exp(-((v-5)/2.4)**2)
        plis+=.004*np.cos(3*u+sg)*doux((v-20)/3)
        t.p[g]+=t.no[g]*plis[:,:,None]
        t.p[g[-2]]=.68*t.p[g[-2]]+.32*(t.p[g[-1]]+t.p[g[-3]])*.5
    t.q=t.reunir(t.p)
    t.p=t.q[t.carte]
    t.no=normales(t.q,t.tri)[t.carte]
