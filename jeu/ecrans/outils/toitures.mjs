// Même implantation que dans le chantier de jeu/ville. Aucun moteur 3D à lancer.
import { writeFileSync } from 'node:fs'
import { plan } from '../../ville/outils/three/monter.mjs'
const { implanter } = await import('../../../src/monde/batiments/maisons.js')
const { alea } = await import('../../../src/monde/batiments/outils.js')
const { maisons } = implanter(alea(1347))
const toits = maisons.map(m => [m.x, m.z, m.l, m.p, -m.a, m.h])
for (const [a,b,c,d] of [...plan.TERRASSES.map(t => t.r), plan.PIGEONNIER,
    plan.EMPRISES.maison, plan.EMPRISES.madrasa, plan.EMPRISES.funduq, plan.EMPRISES.boutique]) {
    toits.push([(a+b)/2, (c+d)/2, b-a, d-c, 0, 7])
}
console.log(toits.length, 'emprises de toits')
writeFileSync(new URL('.planches/toits.json',import.meta.url), JSON.stringify(toits.sort((a,b) => a[5]-b[5])))
