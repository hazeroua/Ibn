"""Vêtements de travail. Pantalon à entrejambe basse, gilet et tabliers."""
import numpy as np
from toile import Toile, doux, ligne, normales, obstacle, lisser, unite
from patrons import grille

def seroual(h):
    # Deux jambes d'un lé plié, rentrées au mollet dans une bride. La partie
    # masquée par la tunique n'est pas conservée sur la silhouette légère.
    t=Toile()
    t.teinte='seroual'
    u=np.linspace(0,1,25)
    v=np.linspace(0,1,27)[:,None]
    depart=min(.797,h.fiche['ourlet']+.193)
    fond=.155 if h.fiche['corps'] in ('paysan','garcon') else .122
    y=depart-(depart-fond)*v
    largeur=np.interp(v,[0,.36,.78,.92,.966,1],[.604,.689,.613,.542,.297,.264])
    patron=grille(largeur*(u-.5),v*(depart-fond+.09))
    for nom,s in [('pan_g',-1),('pan_d',1)]:
        a=u*2*np.pi
        pli=np.sin(5*a+.6+v*1.7)+.62*np.cos(8*a+s-v)
        rayon=largeur/(2*np.pi)+.014*pli*np.sin(np.pi*v)
        x=s*(.096+rayon*np.cos(a))
        z=.005+rayon*np.sin(a)
        q=np.stack([x,y+.006*np.sin(a*3+v*14),z],axis=-1)
        g=t.piece(nom,patron,q,s>0)
        t.coudre(g[:,0],g[:,-1])
        t.epingler(g[0],q[0],.57)
        t.epingler(g[-2:],q[-2:],.98)
    t.unir()
    gauche,droite=[t.carte[t.pieces[n]] for n in ('pan_g','pan_d')]
    def separer(q):
        q[gauche,0]=np.minimum(-.004,q[gauche,0])
        q[droite,0]=np.maximum(.004,q[droite,0])
    t.limite=.024
    t.detendre(h.bvh,.009,.29,pas=149,appui=separer)
    lisser(t,2)
    for cote,m in enumerate((gauche,droite)):
        pli=np.cos(4*np.pi*u+5*cote+v*12)
        t.q[m,1]+=.012*pli*np.exp(-((v-.82)/.12)**2)
        # Résorber l'ampleur par des fronces obliques dans la bride du mollet.
        bas=doux((v-.733)/.267)
        axe=(-1 if cote==0 else 1)*.092
        t.q[m,0]=axe+(t.q[m,0]-axe)*(1-.59*bas)
        t.q[m,2]*=1-.4*bas
        # Dégarnir la partie cachée sous les pans en ménageant le genou.
        dessous=doux((t.q[m,1]-h.fiche['ourlet']+.046)/.094)
        t.q[m,0]=axe+(t.q[m,0]-axe)*(1-.34*dessous)
        t.q[m,2]*=1-.45*dessous
        t.q[m,1]+=.012*np.sin(42*v+4*u)*np.exp(-((v-.77)/.11)**2)
    lisser(t,1,.11)
    return t

def gilet(h,robe):
    # Relever les contours de l'emmanchure sur la tunique. Le gilet reçoit
    # moins d'embu que la robe pour ne pas se décoller du ventre.
    t=Toile()
    t.teinte='dessus'
    for nom,part,s in [('gilet_g','devant',-1),('gilet_d','devant',1),('gilet_dos','dos',0)]:
        g=robe.pieces[part][:18]
        if s: g=g[:,18+s*np.arange(1,19)]
        p=robe.p[g].copy()
        n=robe.no[g]
        u=np.linspace(0,1,g.shape[1])
        v=np.linspace(0,1,len(g))[:,None]
        p+=n*.009
        if s:
            p[:,:,0]+=s*.085*(1-u)**3*doux(1-v*1.58)
            p[:,:,1]-=.027*(1-u)**3*(1-v)
            p[:,:,2]+=.022*(1-u)**2
            # Rentrer sous la tête de manche.
            p[:,:,0]-=s*.051*u**4*doux(1-v*1.7)
            p[:,:,2]+=.017*u**3
        else:
            p[:,:,0]*=1-.207*(2*u-1)**6*doux(1-v*1.7)
            p[:,:,2]-=.017
        patron=grille((u-.5)*h.fiche['largeur']*(.47 if s else 1.),v*.503)
        a=t.piece(nom,patron,p,s<=0)
        t.epingler(a[-1],p[-1],.37)
        t.epingler(a[0],p[0],.44)
        if s: t.epingler(a[:,0],p[:,0],.54)
    ar=t.pieces['gilet_dos']
    for nom,s in [('gilet_g',-1),('gilet_d',1)]:
        g=t.pieces[nom]
        t.coudre(g[0,5:],ar[0,18+s*np.arange(6,19)])
        t.coudre(g[10:,-1],ar[10:,0 if s<0 else -1])
    t.unir()
    t.arriere=np.zeros(t.n,dtype=bool)
    t.arriere[t.carte[ar[1:,:]]]=True
    support=obstacle(robe.q,robe.tri)
    t.detendre(support,.008,.36,pas=142,maintien=.017)
    lisser(t,2)
    for nom,g in t.pieces.items():
        # Creuser l'emmanchure du haut de la clavicule jusqu'à l'aisselle.
        # Plaquer le surplus sur la manche mesurée, en gardant un seul
        # rentré de laine entre les deux surfaces.
        dos=nom=='gilet_dos'
        s=-1 if dos else 1
        u=np.linspace(-1 if dos else 0,1,g.shape[1])
        v=np.linspace(0,1,len(g))[:,None]
        q=t.p[g].copy()
        e=doux((.55-v)/.42)
        q[:,:,0]*=1-.135*abs(u)**3*e
        q[:,:,1]-=.012*e*abs(u)**1.4
        for i,j in np.ndindex(g.shape):
            x,y,z=q[i,j]
            sommet,_,_,_=support.ray_cast((x,1.56,z),(0,-1,0),.21)
            if sommet and i<4 and abs(x)>.066:
                q[i,j,1]=min(y,sommet.y+.008)
            if i>=1 and abs(u[j])<.98:
                p,_,_,_=support.ray_cast((x,q[i,j,1],s*.382),(0,0,-s),.39)
                if p: q[i,j,2]=s*max(s*z,s*p.z+.012)
        q[:,:,2]+=.009*s*np.sin(10*u+5*v)*doux((v-.41)/.36)
        for _ in range(3):
            q[:,1:-1]=.5*q[:,1:-1]+.25*(q[:,:-2]+q[:,2:])
            q[1:-1]=.6*q[1:-1]+.2*(q[:-2]+q[2:])
        t.p[g]=q
        t.p[g[-2:],1]-=.009
        t.p[g[-3:],2]+=-.011 if nom=='gilet_dos' else .008
    t.q=t.reunir(t.p)
    lisser(t,1,.12)
    # La simplification tire des cordes dans les plis. Reporter l'épaisseur
    # sur la couche finie, d'abord en haut puis contre les deux flancs.
    for nom,g in t.pieces.items():
        s=-1 if nom=='gilet_dos' else 1
        q=t.p[g].copy()
        ecart=np.zeros_like(q)
        for i,j in np.ndindex(g.shape):
            x,y,z=q[i,j]
            if i<6:
                haut,_,_,_=support.ray_cast((x,1.58,z),(0,-1,0),.24)
                if haut:
                    ecart[i,j,1]=max(0.,haut.y+.015-y)*doux((6-i)/3.)
            if i>=1:
                app,_,_,_=support.ray_cast((x,y,s*.422),(0,0,-s),.42)
                if app:
                    ecart[i,j,2]=max(0.,s*(app.z-z)+.023)*doux(i/3.)
        for _ in range(5):
            ecart[1:-1,1:-1]=np.maximum(ecart[1:-1,1:-1],.245*(
                ecart[2:,1:-1]+ecart[:-2,1:-1]+ecart[1:-1,:-2]+ecart[1:-1,2:]))
        q+=ecart*[0,1,s]
        for _ in range(2):
            q[:,1:-1]=.6*q[:,1:-1]+.2*(q[:,:-2]+q[:,2:])
        t.p[g]=q
    t.q=t.reunir(t.p)
    lisser(t,2,.19)
    # Retenir seulement la partie de la tunique protégée par les devants
    # et le dos. Décharger la couture de l'épaule sous les deux épaisseurs.
    p=robe.q
    x,y,z=p.T.copy()
    emmanchure=doux((y-1.026)/.079)*doux((.237-abs(x))/.06)
    sous=emmanchure*doux((abs(x)-.036)/.068)
    p[:,1]-=.028*sous*doux((y-1.344)/.095)
    p[:,0]*=1-.117*sous
    p[:,2]-=np.sign(z)*doux(abs(z)/.065)*.033*np.where(z<0,emmanchure,sous)
    lisser(robe,1,.092)
    for nom,g in t.pieces.items():
        a=t.p[g].copy()
        haut=doux((a[:,:,1]-1.328)/.12)
        x=np.abs(a[:,:,0])
        a[:,:,1]-=haut*(.011+.028*doux((x-.093)/.093))
        a[:,:,0]*=1-.059*haut
        a[:,:,2]*=1-.085*haut
        pli=np.sin(47*a[:,:,1]+23*x)*doux((1.292-a[:,:,1])/.16)
        a[:,:,2]+=(1 if nom!='gilet_dos' else -1)*(.008+.01*pli)*doux((1.461-a[:,:,1])/.092)
        a[:,:,1]+=.015*doux((1.104-a[:,:,1])/.044)*doux((.111-x)/.077)
        t.p[g]=a
    t.q=t.reunir(t.p)
    lisser(t,1,.08)
    return t

def tablier(h,robe):
    cuir=h.fiche['port']=='cuir'
    t=Toile()
    t.teinte='dessus'
    u=np.linspace(-1,1,21)
    v=np.linspace(0,1,38)[:,None]
    haut=1.338 if cuir else 1.028
    bas=.364 if cuir else .329
    largeur=np.interp(v,[0,.14,.342,.65,1],[.125,.146,.218,.221,.242] if cuir else [.225,.248,.251,.26,.282])
    patron=grille(u*largeur,v*(haut-bas+.026))
    z=.184+.007*np.cos(12*u+2*v)-.09*u*u+.052*(not cuir)
    q=np.stack([u*largeur*.856,haut-(haut-bas)*v+.02*u**2,z],2)
    support=obstacle(robe.q,robe.tri)
    for i in np.ndindex(q.shape[:2]):
        x,y,z=q[i]
        p,_,_,_=support.ray_cast((x,y,.45),(0,0,-1),.43)
        if p: q[i][2]=p.z+.027
    g=t.piece('bavette',patron,q)
    t.epingler(g[0],q[0],.71)
    t.epingler(g[13 if cuir else 3],q[13 if cuir else 3],.65)
    t.unir()
    t.arriere=np.zeros(t.n,dtype=bool)
    t.detendre(support,.016,.69 if cuir else .31,pas=135,maintien=.012)
    lisser(t,4)
    for i in np.ndindex(g.shape):
        x,y,z=t.q[g[i]]
        p,_,_,_=support.ray_cast((x,y,.47),(0,0,-1),.45)
        if p: t.q[g[i],2]=max(z,p.z+.017)
    # Résorber le surplus de toile sous le lien et casser le bas du
    # tablier de farine. Le cuir résiste davantage à cette flexion.
    pincement=doux((haut-t.q[g,1])/.186)
    t.q[g,2]+=pincement*(.012 if cuir else .022)*np.sin(10*u+v*3.)
    t.q[g,2]+=(.017 if cuir else .022)*np.exp(-((t.q[g,1]-h.taille)/.052)**2)
    t.q[g,1]+=v*v*(.013 if cuir else .021)*np.sin(6*u+.81)
    if not cuir:
        t.q[g,0]*=1-.08*doux(v*4)
        t.q[g,2]-=.012*doux((v-.68)/.32)
    # Repousser le tablier du boulanger sur la tunique terminée. Les
    # cordes de la version légère passent au-dessus des plis du dessous.
    if not cuir:
        for i in np.ndindex(g.shape):
            x,y,z=t.q[g[i]]
            p,_,_,_=support.ray_cast((x,y,.49),(0,0,-1),.47)
            if p: t.q[g[i],2]=max(z,p.z+.033+.011*np.sin(29*x+6*y))
        t.q[g,2]+=.014*doux((v-.15)/.33)
        t.q[g,2]+=.018*doux((v-.69)/.24)
    lisser(t,2,.19)
    return t

def capuchon_porte(h,robe):
    """Deux joues de laine réunies au sommet et sur la ligne de nuque.
    Le bord inférieur suit la couture de col, les devants restent ouverts."""
    t=Toile()
    t.teinte='dessus'
    u=np.linspace(-1,1,49)
    v=np.linspace(0,1,31)[:,None]
    a=np.abs(u)
    signe=np.sign(u)
    # La pince de nuque retire l'excédent à l'encolure.
    largeur=.316-.087*doux((v-.67)/.33)
    patron=grille(u*largeur,.352*v+.067*(1-a)**2-.064*doux((a-.81)/.19)*(1-v))
    angle=a*(np.pi-.31-.29*np.sin(v*np.pi))
    x=.116*np.sin(angle)*signe
    z=.143*(-np.cos(angle))-.018
    # Avant libre à hauteur des joues, sommet prolongé en pointe molle.
    sommet=.174*doux((1-v*3.54))
    x*=1-sommet/.174
    y=1.784-.315*v-.058*v**3*(1-a)**2
    y+=sommet*(.17-.33*a+.16*np.sin(4*a))
    z-=.045*doux(1-v*2.7)*(1-a)
    z+=.032*doux((a-.84)/.16)*doux(1-v*3.1)
    q=np.stack((x,y,z),axis=-1)
    # Relever les points homologues du bord de la jebba, sans tirer le cou.
    av,ar=robe.pieces['devant'],robe.pieces['dos']
    bord=robe.p[np.r_[av[0,16:12:-1],ar[0,12:25],av[0,24:19:-1]]]
    ancrage=np.stack([np.interp(u,np.linspace(-1,1,len(bord)),p) for p in bord.T],1)
    ancrage[:,0]*=1.09
    ancrage[:,2]*=1.12
    ancrage[:,1]-=.002
    k=doux((v-.65)/.35)[:,:,None]
    q=q*(1-k)+ancrage*k
    g=t.piece('voile',patron,q,True)
    t.coudre(g[0,:24],g[0,-1:24:-1])
    t.epingler(g[-1],ancrage,.96)
    t.epingler(g[0,:24],q[0,:24],.33)
    for i in [0,-1]:
        t.epingler(g[1:27,i],q[1:27,i],.52)
    t.unir()
    t.arriere=np.zeros(t.n,dtype=bool)
    t.detendre(obstacle(h.p,h.f),.01,.327,pas=145,maintien=.036)
    lisser(t,2,.22)
    a=t.p[g].copy()
    a[-1]=ancrage
    a+=.43*(q-a)
    pli=doux((v-.51)/.22)*doux((1-v)/.17)
    a[:,:,2]-=pli*(.026+.009*np.sin(v*28+u*5))*(1-u*u)
    a[:,:,0]+=pli*np.sin(28*v+u*4)*.009*signe
    # La couture du sommet se couche vers l'arrière. Répartir son embu
    # au-dessus du crâne au lieu de tendre les joues en pointe.
    haut=doux((.298-v)/.298)
    a[:,:,0]*=1+.36*haut
    a[:,:,1]+=.024*doux((.21-v)/.21)
    a[:,:,1]-=.043*haut*(1-u*u)**2
    a[:,:,1]-=.012*doux((.082-v)/.082)
    a[:,:,2]-=.024*haut*(1-u*u)
    a[:,:,2]-=.029*haut*doux((np.abs(u)-.694)/.306)
    a[:,:,2]-=.014*doux((.59-v)/.28)*doux((np.abs(u)-.65)/.35)
    a[:,:,2]+=.013*doux((v-.43)/.142)*doux((1-v)/.2)*(1-u*u)
    a[:,:,1]+=.009*np.cos(np.pi*u*.69)*np.exp(-((v-.11)/.064)**2)
    t.p[g]=a
    t.q=t.reunir(t.p)
    lisser(t,1,.14)
    return t

def croiser(robe,u,v):
    # Le lé remonte depuis le côté gauche jusqu'à l'épaule opposée.
    # Plisser sous le point de prise et déployer la largeur libre sur la hanche.
    s=(u+1)*.5
    x=-.227+.382*s-.026*v*(.72-s)-.026*np.sin(np.pi*s)
    haut=1.398-.099*np.sin(np.pi*s)+.074*s**1.36
    bas=.839+.596*s**1.44-.113*np.sin(np.pi*s)
    y=(1-v)*haut+v*bas+.009*np.sin(v*13)*s
    z=.194-.083*u*u+.025*np.cos(4*u-2.1*v)
    appui=obstacle(robe.q,robe.tri)
    for i,j in np.ndindex(y.shape):
        p,_,_,_=appui.ray_cast((x[i,j],y[i,j],.47),(0,0,-1),.501)
        if p: z[i,j]=p.z+.029
    plis=.016*np.sin(18*v+u*2.7+.3)+.011*np.sin(9*v+u*3.1)
    z+=plis*(1-.59*s)+.024*doux((v-.41)/.46)
    for _ in range(3):
        z[:,1:-1]=z[:,1:-1]*.54+.23*(z[:,2:]+z[:,:-2])
    # La lisière gauche se glisse sous le bras et rejoint le pan de dos.
    cote=doux((.214-s)/.214)
    x+=cote*(.063-.046*v)
    z-=cote*(.031+.138*doux(v/.48))
    return np.stack((x,y,z),axis=-1)
