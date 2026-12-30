// Les bêtes de la campagne, fabriquées une fois au chargement et prêtées à qui passe près du joueur.
import { suivreDetail } from '../../coeur/detail.js';
import { creerAne, creerChevre, creerMouton } from '../animaux.js';
import { creerDromadaire } from '../dromadaire.js';
import { creerCheval } from '../cheval.js';
import { creerChien } from '../campagne_betes.js';
import { HABITS } from '../ville/habitants.js';

const PORTEE_OMBRE = 26;
export function creerReserve(ctx, fabrique, fiche) {
  const libres = { ane: [], chevre: [], chien: [], dromadaire: [], mouton: [], cavalier: [] }, toutes = [];
  function preparer(b) {
    b.approcher = suivreDetail(b); b.ombre = true; b.mailles = []; b.groupe.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = true; b.mailles.push(o); } }); b.groupe.visible = false; ctx.scene.add(b.groupe); toutes.push(b); return b;
  }
  const ombrer = (b, oui) => { if (b.ombre === oui) return; b.ombre = oui; for (let i = 0; i < b.mailles.length; i++) b.mailles[i].castShadow = oui; };
  const semer = (nom, n, fait) => { for (let i = 0; i < n; i++) { const b = preparer(fait(i)); if (i < 3) for (const k of [2, 1, 0]) b.reglerDetail?.(k); libres[nom].push(b); } };
  semer('ane', 10, (i) => creerAne({ graine: i % 3 + 1, detail: 1 })); semer('chevre', 15, (i) => creerChevre({ graine: i % 4 + 1, detail: 1, taille: 0.86 + 0.05 * (i % 4) })); semer('chien', 9, (i) => creerChien({ graine: i % 4 + 1, detail: 1 }));
  semer('dromadaire', 3, (i) => creerDromadaire({ graine: i + 1, detail: 1 }));
  // Deux cavaliers pressés, homme et cheval d'un seul tenant
  for (const [robe, habit] of [['alezan', 18], ['gris', 5]]) {
    const cheval = preparer(creerCheval({ robe, detail: 1 })), { voix, ...o } = HABITS[habit], homme = fabrique(o); homme.groupe.traverse((q) => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); homme.grosPlan?.(false); homme.reglerDetail?.(1); cheval.selle.add(homme.groupe);
    const dh = suivreDetail(homme), etat = { vitesse: 0, monte: cheval.cavalier, auSol: true, tourne: 0 }, ec = { vitesse: 0, tourne: 0, auSol: true }; for (const k of [2, 0, 1]) cheval.reglerDetail?.(k);
    libres.cavalier.push({ groupe: cheval.groupe, g: fiche({ role: 'voyageur' }), brouter() {}, poser(g, v, dt, d) { cheval.groupe.position.set(g.x, g.y, g.z); cheval.groupe.rotation.y = g.angle; cheval.approcher(d); dh(d); ombrer(cheval, d < PORTEE_OMBRE); if (dt > 0) { ec.vitesse = v; cheval.maj(dt, ec); etat.vitesse = v; homme.maj(dt, etat); } } });
  }
  return {
    libres, toutes, preparer, ombrer,
    prendre(nom, graine) { const l = libres[nom]; if (!l.length) return null; const b = l.splice(Math.abs(graine) % l.length, 1)[0]; b.groupe.visible = true; return b; },
    rendre(nom, b) { b.groupe.visible = false; libres[nom].push(b); },
    poser(b, m, dt, d) { b.groupe.position.set(m.x, m.y, m.z); b.groupe.rotation.y = m.angle; b.approcher(d); ombrer(b, d < PORTEE_OMBRE); b.maj(dt, m.etat); },
    fabriquerMouton: (i) => { const b = preparer(creerMouton({ graine: i % 4 + 1, detail: 1 })); if (i < 4) for (const k of [2, 1, 0]) b.reglerDetail?.(k); return b; },
    liberer() { for (const b of toutes) { b.groupe.removeFromParent(); b.liberer?.(); } },
  };
}
