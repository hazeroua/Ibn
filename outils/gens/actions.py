"""Ce que notre homme sait faire : une vraie prise filmée par action, jamais une pose calculée.

Extraits : (fichier sous .moteur/mouvements, début, fin en secondes). Mains : (gauche, droite).
Sources : mocap.cs.cmu.edu (usage libre, financement NSF EIA-0196217) ; The 100STYLE Dataset - Ian Mason (CC BY 4.0) ;
Mihçin et al., « Database Covering the Previously Excluded Daily Life Activities », doi 10.48623/aperta.252060 (CC BY 4.0).
"""
CMU, PRI, PRI3, PRI2 = "cmu/", "priere/bvh/S0053_M_A25_B24_", "priere/bvh/S0055_M_A27_B25_", "priere/bvh/S0052_M_A23_B29_"

ACTIONS = {
    "debout": dict(extraits=[("100style/bvh/Neutral_ID.bvh", 10.92, 16.92)]),
    "boire": dict(extraits=[(CMU + "80_40.bvh", 3.7, 7.4)], mains=("repos", "rond"), objet="gobelet"),
    "asseoir": dict(extraits=[(PRI3 + "CHT_S.bvh", 4.85, 7.6), (PRI3 + "CHT_S.bvh", 1.2, 3.4)], objet="chaise", ecart=6),
    "sauter": dict(extraits=[(CMU + "16_01.bvh", .15, 2.6)]),
    "habits": dict(extraits=[(CMU + "143_13.bvh", .5, 4.75)], mains=("porte", "porte"), objet="linge", lisse=8),
    "seau": dict(extraits=[(CMU + "70_01.bvh", 1.2, 5.9)], mains=("repos", "poing"), objet="seau"),
    "tapis": dict(extraits=[(PRI + "SQL_S.bvh", .4, 2.6), (CMU + "69_69.bvh", 3.5, 6.1)], mains=("porte", "porte"), objet="tapis", lisse=4),
    "manger": dict(extraits=[(CMU + "80_33.bvh", 1.9, 7.2)], mains=("porte", "poing"), objet="bol"),
    "priere": dict(extraits=[(PRI2 + "RAI_S.bvh", .15, 2.6), (PRI + "RTS_S.bvh", .15, 1.75), (PRI + "SJD_S.bvh", .2, 3.2)],
                   mains=("plat", "plat"), objet="natte", pieds_nus=True, lisse=8),
}
