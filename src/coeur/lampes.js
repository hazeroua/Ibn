/**
 * Braseros, feux, torches et lampes à huile. Une réserve fixe de lumières est prêtée aux sources qui comptent
 * le plus pour l'œil : le nombre de lumières ne change jamais, donc rien n'est recompilé, et rien n'est alloué par image.
 *
 *   const lampes = creerLampes(scene, { nombre: 4, ombres: 2, taille: 512 });
 *   const s = lampes.ajouter({ type: 'brasero', x, y, z, force?, portee?, taille?, flamme?, charbons? });   s.force, s.active, s.zone
 *   lampes.sceller();             une fois toutes les sources posées : fabrique flammes, braises, fumée
 *   lampes.zone = 'dedans';       seules les sources de cette zone éclairent (null : toutes)
 *   lampes.maj(dt, positionCamera)
 *   lampes.air                    à donner à scene.userData.air.lampes
 *
 * `y` est la base de la flamme. `force` est en candelas : l'éclairement vaut force / distance².
 * Les lumières les plus importantes, dans la limite de `ombres`, projettent des ombres.
 */
import * as THREE from 'three';
import { creerFeux, creerCharbons } from './rendu/flammes.js';
import { creerHasard } from './hasard.js';

const TYPES = {
  brasero: { force: 52, portee: 22, haut: 0.3, teinte: 0xffc290, danse: 0.035, vif: 0.16 },
  feu: { force: 60, portee: 26, haut: 0.7, teinte: 0xffc08a, danse: 0.07, vif: 0.2 },
  torche: { force: 16, portee: 14, haut: 0.25, teinte: 0xffc492, danse: 0.04, vif: 0.2 },
  huile: { force: 3, portee: 11, haut: 0.045, teinte: 0xffca9c, danse: 0.004, vif: 0.09 },
};
/** Bruit lissé à une dimension : le vacillement n'a ni rythme ni raccord. */
const b1 = (t, g) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f), h = (n) => { const s = Math.sin(n * 127.1 + g * 311.7) * 43758.5453; return s - Math.floor(s); }; return h(i) * (1 - u) + h(i + 1) * u - 0.5; };

export function creerLampes(scene, { nombre = 4, ombres = 2, taille = 512, rayonOmbre = 3.2 } = {}) {
  const sources = [], temps = { value: 0 }, groupe = new THREE.Group(), alea = creerHasard(1401); groupe.name = 'lampes'; scene.add(groupe);
  const lumieres = Array.from({ length: nombre }, (_, i) => {
    const l = new THREE.PointLight(0xff8a40, 0, 16, 2); l.castShadow = i < ombres;
    if (l.castShadow) { l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; l.shadow.mapSize.set(taille, taille); l.shadow.camera.near = 0.06; l.shadow.bias = -0.0012; l.shadow.normalBias = 0.018; l.shadow.radius = rayonOmbre; }
    scene.add(l); return { l, source: null, fondu: 0, age: 0 };
  });
  const air = lumieres.map(({ l }) => ({ position: l.position, couleur: l.color, force: 0, portee: 14 }));
  let revue = 0, zone = null, feux = null, charbons = null;

  const poids = (s, oeil) => (!s.active || (zone && s.zone !== zone) ? 0 : s.force / (6 + (s.x - oeil.x) ** 2 + (s.z - oeil.z) ** 2 + (s.y - oeil.y) ** 2) * (s.majeure ? 100 : 1));
  /** Choisit les sources servies ; celles qui restent gardent leur lumière, pour que rien ne saute. */
  function repartir(oeil, net) {
    if (net) for (let i = 0; i < ombres; i++) lumieres[i].l.shadow.needsUpdate = true;
    for (const s of sources) { s.poids = poids(s, oeil); s.rang = -1; }
    for (let k = 0; k < nombre; k++) { let m = null; for (const s of sources) if (s.rang < 0 && s.poids > 0 && (!m || s.poids > m.poids)) m = s; if (!m) break; m.rang = k; }
    for (let i = 0; i < nombre; i++) { const p = lumieres[i], s = p.source; if (s && (s.rang < 0 || (net && i < ombres !== s.rang < ombres))) { if (net) { p.source = null; p.fondu = 0; s.lampe = -1; } else p.sortant = true; } else p.sortant = false; }
    for (let k = 0; k < nombre; k++) for (const s of sources) { // les plus importantes d'abord : elles prennent les lumières à ombres
      if (s.rang !== k || s.lampe >= 0) continue;
      for (let i = 0; i < nombre; i++) { const p = lumieres[i]; if (!p.source) { p.source = s; s.lampe = i; p.fondu = net ? 1 : 0; p.sortant = false; break; } }
    }
  }

  const api = {
    groupe, sources, lumieres: lumieres.map((p) => p.l), air, temps,
    get zone() { return zone; }, set zone(z) { if (z !== zone) { zone = z; revue = -1; } },
    ajouter(o) { const t = TYPES[o.type ?? 'feu'], s = { taille: 1, active: true, zone: null, majeure: false, ...o, force: o.force ?? t.force, portee: o.portee ?? t.portee, reglage: t, lampe: -1, rang: -1, poids: 0, graine: sources.length * 3.7 + 1 }; sources.push(s); return s; },
    sceller() {
      const f = sources.filter((s) => s.flamme !== false); if (f.length) groupe.add(feux = creerFeux(f, temps));
      const c = sources.filter((s) => s.charbons); if (c.length) groupe.add(charbons = creerCharbons(c.map((s) => ({ x: s.x, y: s.y - 0.05, z: s.z, rayon: s.charbons })), temps, alea));
      return api;
    },
    maj(dt, oeil) {
      temps.value += dt; const t = temps.value;
      if ((revue -= dt) < 0 || revue > 1) { repartir(oeil, revue < -0.9 || t < 0.1); revue = 0.3; }
      for (let i = 0; i < nombre; i++) {
        const p = lumieres[i], s = p.source, l = p.l; p.fondu = Math.min(1, Math.max(0, p.fondu + (p.sortant ? -dt : dt) * 1.6));
        if (s && p.sortant && p.fondu <= 0) { s.lampe = -1; p.source = null; revue = -0.5; }
        if (!p.source) { l.intensity = 0; air[i].force = 0; continue; }
        const r = s.reglage, g = s.graine, lent = b1(t * 1.3, g) * 0.9 + b1(t * 3.7, g + 1) * 0.7, vite = b1(t * 6.1, g + 2) * 0.32, k = 1 + (lent + vite) * r.vif * 2;
        // Une ombre coûte cher : 25 par seconde pour un feu, 4 pour une lampe immobile
        if (i < ombres && (p.age += dt) >= (r.danse > 0.01 ? 0.04 : 0.25)) { p.age = 0; l.shadow.needsUpdate = true; }
        l.intensity = s.force * k * p.fondu; l.distance = s.portee;
        l.color.set(s.teinte ?? r.teinte); l.color.g *= 0.94 + 0.1 * k * 0.6; // plus vive, la flamme tire vers le jaune
        l.position.set(s.x + b1(t * 4.3, g + 5) * r.danse * 2, s.y + r.haut * s.taille + b1(t * 5.1, g + 6) * r.danse * 2, s.z + b1(t * 3.9, g + 7) * r.danse * 2);
        air[i].force = l.intensity * (s.reglage === TYPES.feu ? 0.45 : 1); /* l'air autour d'un grand feu ne doit pas noyer la flamme */ air[i].portee = s.portee * 0.3;
      }
    },
    liberer() { feux?.userData.liberer(); if (charbons) { charbons.geometry.dispose(); charbons.material.dispose(); } for (const { l } of lumieres) { l.shadow?.dispose?.(); l.removeFromParent(); } groupe.removeFromParent(); },
  };
  return api;
}
