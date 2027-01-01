"""Burnous ouvert, gousset d'encolure et capuchon rejeté. Voile enveloppant."""
import numpy as np
from toile import Toile, obstacle, ligne, doux, normales, unite, lisser
from patrons import grille

def poser_revers(p,robe,centre=.02):
    # La lèvre inférieure s'appuie sur le buste et le haut de manche.
    # Un fin jour reste au milieu pour le fermoir et le galon.
    support=obstacle(robe.q,robe.tri)
    for i in np.ndindex(p.shape[:2]):
        x,y,z=p[i]
        if y>1.449 or z<-.016: continue
        v,_,_,_=support.ray_cast((x,y,.42),(0,0,-1),.43)
        if v:
            jeu=.009+centre*(1-doux(abs(x)/.066))
            p[i][2]=z+(v.z+jeu-z)*doux((1.449-y)/.081)*.88


def enveloppe(pieces):
    f,p=[],[]
    debut=0
    for t in pieces:
        f.extend(t.f+debut)
        p.extend(t.p)
        debut+=len(t.p)
    return obstacle(np.array(p),np.array(f))

def bordure(t,g):
    t.ourlets.append(g)

def burnous(h,robe):
    t=Toile()
    t.teinte='dessus'
    # Grand lé du dos. Le haut suit la piqûre d'épaule de la tunique.
    u=np.linspace(-1,1,41)
    v=np.linspace(0,1,53)[:,None]
    # Demi-cercle fendu. Les tout premiers centimètres du rayon forment
    # l'échancrure du cou. Les deux devants complètent le secteur du dos.
    port=h.fiche['port']
    longueur=h.fiche.get('cape',1.125)
    rayon=.29+longueur*v
    patron=grille(rayon*np.sin(.31*np.pi*u),rayon*np.cos(.31*np.pi*u))
    r=robe.p[robe.pieces['dos'][0]]
    rep=ligne([np.linspace(-1,1,len(r)),*r.T],u)
    rep[:,1]+=.012
    rep[:,1]-=.024*doux((np.abs(u)-.64)/.36)
    rep[:,2]-=.013
    rep[:,0]*=1.054
    descente=doux(v*5)[:,:,None]
    largeur=ligne([[0,.18,.5,1],[.256,.302,.329,.407]],v)[:,:,0]
    x=np.sin(u*1.52)*largeur
    y=1.473-1.144*v-.046*np.abs(u)
    pli=np.interp(u,[-1,-.93,-.79,-.67,-.51,-.39,-.27,-.11,.04,.16,.29,.45,.55,.72,.84,.93,1],
        [0,-1,.48,-.4,.51,-1,0,-.8,.25,-.6,.41,-1,.04,-.47,.5,-.4,.33])
    z=-.174+.072*u**4+(.067+.038*v)*pli-.057*v
    q=np.stack((x,y,z),axis=-1)
    q[:,:,0]=q[:,:,0]*descente[:,:,0]+rep[:,0]*(1-descente[:,:,0])
    q[:,:,2]=q[:,:,2]*doux(v*9)+rep[:,2]*(1-doux(v*9))
    q[:,:,1]=rep[:,1]-longueur*v
    dos=t.piece('manteau',patron,q,True)
    t.epingler(dos[0],rep,.68)
    bordure(t,dos[-1])
    # Deux devants en biais couvrent l'épaule, laissent sortir le bras puis
    # repartent derrière lui. La petite couture pectorale reprend la traction.
    for s,nom in [(1,'revers_d'),(-1,'revers_g')]:
        u=np.linspace(0,1,15)
        v=np.linspace(0,1,53)[:,None]
        rayon=.29+longueur*v
        patron=grille(rayon*np.sin(.19*np.pi*u),rayon*np.cos(.19*np.pi*u))
        g=dos[0,20+s*np.arange(6,21)]
        haut=rep[20+s*np.arange(6,21)]
        # Épingler la prise de poitrine puis les deux grands biais à
        # l'extérieur du bras. Les pointes s'ouvrent avec le mouvement.
        av=ligne([[0,.047,.107,.144,.21,.32,.5,.75,1],
               [.085,.042,.002,.003,.121,.281,.312,.329,.39],
               [.052,.127,.164,.174,.159,.103,-.042,-.047,-.021]],v)
        if port=='ferme':
            # Épingler les lés bord à bord presque jusqu'à la ceinture.
            av=ligne([[0,.05,.1,.32,.44,.61,.8,1],
                     [.086,.046,0,0,.059,.141,.174,.198],
                     [.058,.126,.163,.183,.199,.193,.181,.22]],v)
        elif port=='rejete' and s==1:
            av=ligne([[0,.06,.12,.19,.32,.53,1],
                     [.086,.122,.184,.236,.25,.261,.289],
                     [.059,.109,.114,.051,-.071,-.151,-.173]],v)
        elif port=='cavalier':
            av=ligne([[0,.091,.164,.21,.36,.48,.73,1],
                     [.086,.061,.038,.057,.147,.31,.324,.334],
                     [.046,.115,.149,.158,.146,.069,-.051,-.12]],v)
        xx=av[:,:,0]*(1-u)+largeur*u
        zz=av[:,:,1]*(1-u)+z[:,40,None]*u
        xx+=.063*np.sin(np.pi*u)*doux(v*4)
        zz+=doux(v*4)*(.04*np.sin(u*11+v)-.025*np.sin(u*19-v))
        if port=='ferme':
            zz+=.125*np.sin(np.pi*u)*doux(v*5.2)
        q=np.stack((s*xx,haut[:,1]-longueur*v,zz),axis=-1)
        debut=doux(v*10)[:,:,None]
        q=q*debut+haut*(1-debut)
        q[:,:,1]=haut[:,1]-longueur*v
        q[:,0,0]=av[:,0,0]*s
        q[:,0,2]=av[:,0,1]
        q[:1]=haut
        q[:,-1]=np.array(t.p)[dos[:,-1 if s==1 else 0]]
        a=t.piece(nom,patron,q,s<0)
        t.coudre(g,a[0])
        cote=-1 if s==1 else 0
        if port=='ferme':
            # Fente à chaque coude pour laisser sortir la main du port fermé.
            t.coudre(a[:10,-1],dos[:10,cote])
            t.coudre(a[35:,-1],dos[35:,cote])
        else:
            t.coudre(a[:,-1],dos[:,cote])
        t.epingler(a[:11,0],q[:11,0],.64)
        t.epingler(a[11:24,0],q[11:24,0],.18)
        t.epingler(a[24:,0],q[24:,0],.022)
        bordure(t,a[-1])
    if port not in ('rejete','cavalier'):
        fin=17 if port=='ferme' else 8
        t.coudre(t.pieces['revers_d'][5:fin,0],t.pieces['revers_g'][5:fin,0])
    t.unir()
    t.arriere=np.zeros(t.n,dtype=bool)
    t.arriere[t.carte[dos[3:]]]=True
    t.ceint=h.taille
    # Conserver l'ampleur au bas et répartir le surplus dans les creux.
    depart=t.q.copy()
    maintien=(.004+.028*doux((depart[:,1]-1.23)/.17))[:,None]
    t.detendre(obstacle(robe.q,robe.tri),.014,.55,pas=264,maintien=maintien)
    lisser(t,4,.28)
    # Réserver la course du coude dans la marge de la fente. Le bas reste libre.
    p=t.q
    c=t.carte[dos]
    largeur=doux((abs(p[c,0])-.092)/.095)
    e=doux((1.459-p[c,1])/.122)*doux((p[c,1]-.88)/.20)
    p[c,2]-=e*(.008+.044*largeur)
    p[c[0],1]+=.002
    # Repassage des grands plis de charge au droit des omoplates.
    poids=doux((1.458-p[c,1])/.32)
    p[c,2]-=poids*(.028+.045*np.cos(np.linspace(-4.3,4.3,41)*np.pi+v*.74))
    p[c,1]+=.017*v**3*np.cos(np.linspace(-4.3,4.3,41)*np.pi+v*.74)
    for nom in ('revers_d','revers_g'):
        a=t.carte[t.pieces[nom]]
        revers=p[a].copy()
        poser_revers(revers[:15],robe,.016)
        # Le bord du revers suit le dessus de la manche même lorsque le bras
        # avance. Résorber le repli de la pointe par une courbe de couture.
        largeur=doux((abs(revers[:,:,0])-.092)/.086)
        appui=largeur*doux((1.474-revers[:,:,1])/.087)
        revers[:,:,2]+=.022*appui
        revers[:,:,0]+=.009*np.sign(revers[:,:,0])*appui
        for _ in range(3):
            revers[:,1:-1]=.5*revers[:,1:-1]+.25*(revers[:,:-2]+revers[:,2:])
            revers[1:-1]=.6*revers[1:-1]+.2*(revers[:-2]+revers[2:])
        jet=doux((1.28-revers[:,:,1])/.16)
        revers[:,:,0]+=np.sign(revers[:,:,0])*jet*.024*np.sin(14*u+1.23*v)
        revers[:,:,2]+=.021*jet*np.sin(15*u-.79*v)
        # Rejeter le milieu du lé derrière la manche avant la détente du bras.
        contour=doux((1.36-revers[:,:,1])/.17)*doux((revers[:,:,1]-.77)/.22)
        revers[:,:,0]+=np.sign(revers[:,:,0])*.033*contour*np.sin(np.pi*u)
        revers[:,:,2]-=.084*contour*doux((u-.04)/.41)*doux((1.208-revers[:,:,1])/.12)
        # Relever le devant sur les têtes de manches, par la couture et non
        # par la tangente commune des différentes pièces du gousset.
        epaule=doux((1.445-revers[:,:,1])/.127)*doux((revers[:,:,1]-1.07)/.114)
        revers[:,:,2]+=.022*epaule*doux((.78-u)/.33)
        revers[:,:,0]+=np.sign(revers[:,:,0])*.012*epaule*np.sin(np.pi*u)
        revers[:,-1]=p[a[:,-1]]
        p[a]=revers
        p[a,1]+=.004*doux((p[a,1]-1.35)/.09)
    taille=doux((1.258-p[:,1])/.369)
    retombe=doux((p[:,1]-.336)/.578)
    p[:,0]*=1-taille*(.084+.071*retombe)
    p[:,2]-=taille*.043*doux((np.abs(p[:,0])-.21)/.114)
    if port=='ferme':
        for nom in ('revers_d','revers_g'):
            a=t.carte[t.pieces[nom]]
            revers=p[a].copy()
            pression=doux((1.425-revers[:,:,1])/.129)*(1-u**5)
            # Sous la courte fermeture pectorale, éviter de cumuler le jeu
            # des deux revers sur la même couture partagée.
            revers[:,:,2]+=(.026+.014*np.sin(12*u+2*v))*pression
            revers[:,:,2]+=.022*doux((v-.35)/.28)*(1-u**4)
            revers[:,:,1]+=.011*doux((.105-v)/.105)
            cote=1 if nom=='revers_d' else -1
            jet=doux((v-.129)/.155)*doux((.726-v)/.126)
            # Rabattre l'ouverture sur le biceps, puis sous l'avant-bras.
            revers[:,:,0]=cote*(abs(revers[:,:,0])*(1-jet*.41*u**2))
            revers[:,:,2]+=.073*jet*u**1.5
            for _ in range(7):
                revers[:,1:-1]=.5*revers[:,1:-1]+.25*(revers[:,2:]+revers[:,:-2])
                revers[1:-1]=.5*revers[1:-1]+.25*(revers[2:]+revers[:-2])
            p[a[:,1:-1]]=revers[:,1:-1]
            p[a[10:35,-1]]=revers[10:35,-1]
            p[a[:,0]]=revers[:,0]
    if port=='rejete':
        oblique=doux((p[:,0]+.229)/.47)
        chute=np.clip((1.446-p[:,1])/longueur,0,1)
        p[:,1]+=.273*oblique*chute
        # Le pan est ramené sur l'omoplate. La traction diminue dans
        # la hauteur du lé pour éviter un palier rigide au-dessus du bras.
        rejet=doux((p[:,0]-.105)/.167)*doux(chute*4.9)
        p[:,2]-=.071*rejet
        p[:,0]*=1-.296*rejet
    if port=='cavalier':
        # Les pointes raccourcies dégagent la besace et le haut de la cuisse.
        p[:,2]-=.051*taille
        p[:,0]*=1-.12*taille
    lisser(t,1,.13)
    return t

def capuche(h,cape):
    t=Toile()
    t.teinte='dessus'
    # Capuche doublée rabattue dans le dos. Couture médiane en pointe.
    u=np.linspace(-1,1,21)
    v=np.linspace(0,1,21)[:,None]
    patron=grille(u*(.211-.182*v**2),.36*v+.045*(1-u*u))
    dos=cape.p[cape.pieces['manteau']]
    for s,nom in [(1,'capuchon'),(-1,'doublure')]:
        x=u*(.178-.153*v**1.72)+.014*v**2
        y=1.478-.389*v+.022*u**2-.07*(1-u**2)*(1-v)**3
        z=-.175-.113*np.sin(v*2)+.052*u*u-.034*(s==1)*(1-v)*np.cos(u*5)
        q=np.stack([x,y,z],2)
        g=t.piece(nom,patron,q,s>0)
        if s==1:
            avant=g
            bordure(t,g[0])
        else:
            t.coudre(g[:,-1],avant[:,-1])
            t.coudre(g[:,0],avant[:,0])
            t.coudre(g[-1],avant[-1])
            t.epingler(g[0],dos[1,10:31]-[0,0,.013],.7)
        t.epingler(g[:2,0],dos[:2,10]-[0,0,.02],.58)
        t.epingler(g[:2,-1],dos[:2,30]-[0,0,.02],.58)
    t.unir()
    t.arriere=np.ones(t.n,dtype=bool)
    t.detendre(obstacle(cape.q,cape.tri),.014,.48,pas=190)
    # Une doublure ne doit pas traverser la lèvre brodée du capuchon.
    a=t.carte[t.pieces["capuchon"]]
    b=t.carte[t.pieces["doublure"]]
    t.q[a,2]=np.minimum(t.q[a,2],t.q[b,2]-.008*(a!=b))
    # La lèvre extérieure contourne la poche formée par la doublure.
    largeur=doux((1-u*u)*2.)
    t.q[a,2]-=largeur*(1-v*v)*(.044+.031*np.sin(2.6*np.pi*v+3*u))
    t.q[a,1]-=.027*largeur*(1-v)**3
    lisser(t,2)
    return t

def voile(h,robe):
    # Un lé de lin, du bord du front jusqu'au milieu du dos. Deux coins
    # rabattus, celui de gauche passe sous l'autre au creux de la clavicule.
    t=Toile()
    t.teinte='dessus'
    u=np.linspace(-1,1,49)
    largeur=np.abs(u)
    signe=np.sign(u)
    v=np.linspace(0,1,41)[:,None]
    coiffe=h.fiche['port']=='capuchon'
    if coiffe:
        from metiers import capuchon_porte
        return capuchon_porte(h,robe)
    court=h.fiche['port']=='foulard'
    grand=h.fiche['port']=='haik'
    patron=grille(u*(.422 if court else .467),v*(.544 if court else .742))
    a=[0,.09,.19,.3,.43,.57,.7,.83,1]
    cles=[
        ([0,.04,.067,.078,.073,.078,.115,.134,.127],
        [1.698,1.694,1.665,1.622,1.555,1.503,1.46,1.413,1.326],
        [.121,.119,.094,.069,.061,.079,.102,.127,.144]),
        ([0,.047,.079,.095,.1,.103,.124,.172,.204],
        [1.763,1.751,1.71,1.661,1.596,1.524,1.48,1.436,1.404],
        [-.015,-.015,-.015,-.016,-.016,-.012,-.01,-.006,.025]),
        ([0,.047,.085,.097,.105,.115,.155,.19,.214],
        [1.721,1.708,1.672,1.614,1.552,1.491,1.465,1.423,1.356],
        [-.105,-.099,-.078,-.061,-.054,-.057,-.064,-.074,-.068]),
        ([0,.045,.086,.108,.14,.164,.198,.22,.236],
        [1.526,1.526,1.52,1.513,1.498,1.465,1.431,1.386,1.321],
        [-.136,-.134,-.126,-.118,-.104,-.098,-.091,-.084,-.082]),
        ([0,.045,.08,.113,.146,.168,.199,.221,.239],
        [1.08,1.084,1.102,1.136,1.153,1.166,1.178,1.188,1.209],
        [-.164,-.177,-.154,-.161,-.151,-.132,-.13,-.116,-.098])]
    sections=np.stack([ligne([a,*grille_guide],largeur) for grille_guide in cles])
    sections[:,:,0]*=signe
    q=np.stack([ligne([[0,.145,.287,.5,1],*sections[:,i,:].T],v[:,0]) for i in range(len(u))],axis=1)
    # Un coin plus long est rejeté derrière l'épaule gauche.
    jet=doux((u+.15)/.98)
    allonge=h.fiche.get('jet',.02 if court else .193)
    surplus=h.fiche.get('traine',0.)
    bas=doux((v-.49)/.51)
    if court:
        # Rabattre le petit foulard à la nuque et retenir ses extrémités.
        q[:,:,1]+=bas*(.326-.071*largeur)
        q[:,:,0]*=1-.39*bas
        q[:,:,2]+=.047*bas
        q[:,:,1]+=.107*doux((largeur-.61)/.39)*doux((.44-v)/.44)
        q[:,:,0]*=1-.28*doux((largeur-.47)/.53)*doux((.5-v)/.5)
    q[:,:,1]-=bas*(allonge*jet+surplus)
    q[:,:,0]+=bas*(.044*jet+.15*surplus*u)
    q[:,:,2]-=bas*(.07*jet+.061*surplus)
    patron[:,:,1]+=bas*(allonge*jet+surplus)
    g=t.piece('voile',patron,q,True)
    t.epingler(g[0,8:41],q[0,8:41],.88)
    t.epingler(g[6,17:32],q[6,17:32],.59)
    for i in [0,-1]:
        t.epingler(g[5:13,i],q[5:13,i],.17)
        t.epingler(g[0,i:i+1] if i==0 else g[0,-1:],q[0,i],.65)
    t.epingler(g[-1],q[-1],.035)
    t.ourlets.append(g[-1])
    # Extrémité croisée, avec embu entre la gorge et l'épaule.
    u=np.linspace(-1,1,29)
    v=np.linspace(0,1,13)[:,None]
    biais=grille(.239*u+.034*v,.23*v)
    x=ligne([[-1,-.76,-.55,0,.52,.76,1],[-.201,-.126,-.074,.006,.076,.124,.193]],u)[:,0]
    haut=ligne([[-1,-.76,-.55,0,.52,.76,1],[1.417,1.477,1.519,1.487,1.537,1.48,1.408],
                 [.01,.069,.086,.104,.074,.042,.006]],u)
    bas=ligne([[-1,-.76,-.55,0,.52,.76,1],[1.32,1.251,1.227,1.231,1.282,1.328,1.38],
               [.073,.119,.156,.176,.144,.097,.065]],u)
    q=np.stack([x*(1+.29*v*(1-u*u)),(1-v)*haut[:,0]+v*bas[:,0],
               (1-v)*haut[:,1]+v*bas[:,1]+.018*np.sin(np.pi*v)],2)
    if court:
        q[:,:,0]*=.722
        q[:,:,1]+=.139*v-.008*u
        q[:,:,2]-=.027*v
        biais*=.686
    q[:,:,1]-=v*h.fiche.get('drap',0.)*(1-.44*u*u)
    biais[:,:,1]+=v*h.fiche.get('drap',0.)*(1-.44*u*u)
    if grand:
        from metiers import croiser
        q=croiser(robe,u,v)
        biais=grille(.347*u+.104*v,.387*v-.12*u*v)
    bord=q[-1].copy()
    a=t.piece('foulard',biais,q)
    t.epingler(a[0],q[0],.49)
    t.epingler(a[:,0],q[:,0],.23)
    t.epingler(a[:,-1],q[:,-1],.26)
    t.epingler(a[-1],bord,.14)
    t.ourlets.append(a[-1])
    t.unir()
    t.arriere=np.zeros(t.n,dtype=bool)
    t.arriere[t.carte[g[17:]]]=True
    bvh=obstacle(np.vstack((h.p,robe.q)),np.vstack((h.f,robe.tri+len(h.p))))
    t.detendre(bvh,.009,.265,pas=257)
    lisser(t,4,.32)
    # La boîte crânienne du portrait validé est distincte du mannequin de coupe.
    # Reporter la marge nécessaire à la nuque sur le lin, sans déplacer le portrait.
    axe=t.p[g].copy()
    masque=doux((axe[:,:,1]-1.51)/.108)*doux(-axe[:,:,2]/.045)
    axe[:,:,2]-=masque*.024
    axe[:,:,1]+=.011*doux((axe[:,:,1]-1.62)/.08)
    axe[:,:,2]+=.009*doux((axe[:,:,1]-1.598)/.06)*doux(axe[:,:,2]/.044)
    axe[:,:,1]+=.008*doux((abs(axe[:,:,0])-.119)/.055)*doux((axe[:,:,1]-1.29)/.082)
    marge=doux((abs(axe[:,:,0])-.071)/.087)*doux((1.436-axe[:,:,1])/.181)
    axe[:,:,2]-=marge*doux(-axe[:,:,2]/.043)*.066
    # Déployer le pan dans la diagonale du dos, sans plier l'arête en dents.
    chute=doux((np.linspace(0,1,len(axe))[:,None]-.57)/.43)
    largeur=np.linspace(-1.,1.,axe.shape[1])
    axe[:,:,1]-=chute*(.096*(1-largeur**2)+.076*largeur)*(.19 if court else 1.)
    axe[:,:,2]-=chute*.04*(1-largeur**2)
    for _ in range(3):
        axe[-7:,1:-1]=.5*axe[-7:,1:-1]+.25*(axe[-7:,2:]+axe[-7:,:-2])
    # Ramener le bout du voile sous le poids du retour d'ourlet.
    chute=doux((np.linspace(0,1,len(axe))[:,None]-.68)/.32)
    axe[:,:,2]=axe[:,:,2]*(1-.79*chute)+(-.208+.023*np.cos(11*largeur))*chute*.79
    if court:
        axe[:,:,2]+=.051*chute
    if grand:
        axe[:,:,0]*=1-.19*chute
        axe[:,:,2]-=.028*chute
    if court or grand:
        for _ in range(6):
            axe[18:,1:-1]=.5*axe[18:,1:-1]+.25*(axe[18:,:-2]+axe[18:,2:])
            axe[18:,0]=.5*(axe[18:,0]+axe[18:,1])
            axe[18:,-1]=.5*(axe[18:,-1]+axe[18:,-2])
        axe[-1,:,1]=axe[-2,:,1]-.017
    for j in range(len(axe)-7,len(axe)):
        axe[j,:,1]=np.minimum(axe[j,:,1],axe[j-1,:,1]-.008)
    t.p[g]=axe
    revers=t.p[a].copy()
    poser_revers(revers,robe,.011)
    # Couvrir les deux coins repliés du voile, jusque sous la clavicule.
    # Les croisements sont cherchés seulement sur le devant du lé.
    triangles=t.f[np.isin(t.f,g[:9]).all(axis=1)]
    guide=obstacle(t.p,triangles)
    for i in np.ndindex(revers.shape[:2]):
        x,y,z=revers[i]
        v,_,_,_=guide.ray_cast((x,y,.39),(0,0,-1),.385)
        if v:
            revers[i][2]=max(z,v.z+.012)
    revers[:,:,2]+=.017*doux((abs(revers[:,:,0])-.05)/.045)
    revers[1:-1,1:-1]=.44*revers[1:-1,1:-1]+.14*(revers[1:-1,2:]+revers[1:-1,:-2]+revers[2:,1:-1]+revers[:-2,1:-1])
    # Le retour est pressé sur toute la courbe, du bord de manche à
    # l'épaule opposée. Dissiper les fronces à mesure qu'on rejoint l'ourlet.
    for _ in range(5):
        bord[1:-1]=.5*bord[1:-1]+.25*(bord[:-2]+bord[2:])
    bord[:,2]+=.018*(1-u*u)+.009*np.sin(7*u+1.)
    bord[:,0]*=1.08
    v=np.linspace(0,1,len(revers))[:,None]
    revers=revers*(1-v[:,:,None]**2)+bord*v[:,:,None]**2
    revers[:,:,2]+=(.01*np.sin(10*u-3*v)+.019*np.sin(8*v+3*u))*np.sin(np.pi*v)
    for _ in range(3):
        revers[:,1:-1]=.6*revers[:,1:-1]+.2*(revers[:,2:]+revers[:,:-2])
        revers[1:-1]=.6*revers[1:-1]+.2*(revers[2:]+revers[:-2])
    poser_revers(revers,robe,.018)
    revers[:,:,2]+=.009
    for _ in range(2):
        revers[:,1:-1]=.6*revers[:,1:-1]+.2*(revers[:,2:]+revers[:,:-2])
    cale=obstacle(robe.q,robe.tri)
    for i in np.ndindex(revers.shape[:2]):
        x,y,z=revers[i]
        for couche in (guide,cale):
            touche,_,_,_=couche.ray_cast((x,y,.42),(0,0,-1),.408)
            if touche:
                revers[i][2]=max(revers[i][2],touche.z+.022)
    for _ in range(4):
        revers[:,1:-1]=.5*revers[:,1:-1]+.25*(revers[:,2:]+revers[:,:-2])
        revers[1:-1]=.66*revers[1:-1]+.17*(revers[2:]+revers[:-2])
    revers[:,:,2]+=.022*doux((abs(revers[:,:,0])-.068)/.091)*doux((1.481-revers[:,:,1])/.145)
    if court:
        # Rabattre les angles et glisser le biais sous les deux coins retenus.
        revers[:,:,1]-=.024*(1-u*u)*v
        for _ in range(4):
            revers[:,0]=.56*revers[:,0]+.44*revers[:,1]
            revers[:,-1]=.56*revers[:,-1]+.44*revers[:,-2]
            revers[1:-1]=.6*revers[1:-1]+.2*(revers[2:]+revers[:-2])
        revers[:,:,2]+=.01*(1-u*u)
        # Descendre le bas de l'écharpe le long du buste. Le col intérieur
        # reste masqué lors d'un mouvement de tête.
        revers[:,:,2]+=.018*(1-u*u)*np.exp(-((v-.52)/.36)**2)
    if grand:
        from metiers import croiser
        # Le bord qui vient du flanc remonte contre l'épingle d'épaule.
        repere=croiser(robe,u,v)
        revers=.22*revers+.78*repere
        revers[:,:,1]=.89*repere[:,:,1]+.11*revers[:,:,1]
        poser_revers(revers,robe,.019)
        revers[:,:,2]+=.012+.021*np.sin(13*v+u*1.3)*np.sin(np.pi*v)
        cote=doux((-.65-u)/.35)*doux(v/.31)
        revers[:,:,2]-=cote*.098
        revers[:,:,0]-=cote*.018
        # Le pli d'épaule est arrêté par une petite fibule de cuivre.
        prise=doux((u-.69)/.31)
        revers[:,:,1]-=.028*prise*v
        revers[:,:,2]-=.016*prise
        revers[:,:,2]+=.011*np.sin(v*16+u*3)*doux((u-.21)/.62)
    t.p[a]=revers
    t.p[a,1]+=.006
    t.q=t.reunir(t.p)
    t.no=normales(t.q,t.tri)[t.carte]
    return t
