/** Les étals sont posés par vivant/objets_vifs, après la ville. Garder la pose debout. */
import { spawnSync } from 'node:child_process';
import { writeFileSync, unlinkSync } from 'node:fs';
import { RACINE, monter, THREE } from './monter.mjs';

export async function poserEtals(ctx, tunis) {
  const { creerEtals } = await import('../../../../src/vivant/objets_vifs/etals.js');
  const { creerEndroits } = await import('../../../../src/vivant/endroits.js');
  const { SCENES_VILLE } = await import('../../../../src/personnages/ville/scenes_ville.js');
  const scenes = SCENES_VILLE.filter(s => Array.isArray(s.lieu)).map(s => ({ x: s.lieu[0], z: s.lieu[1] }));
  ctx.tunis = tunis;
  ctx.pnj = { foule: { vie: { scenes: { scenes } } } };
  creerEtals(ctx, creerEndroits(ctx));
  ctx.scene.updateMatrixWorld(true);
  return ctx.scene.children.filter(c => c.name === 'étal');
}

// Une surface par étal. Les 44 fruits gardent leur teinte et leur place, sous une forme simple à distance.
function fabriquer() {
  const { ctx, tunis } = monter();
  return poserEtals(ctx, tunis).then(tables => {
    const fruits = ctx.scene.getObjectByName('fruits des étals'), m = new THREE.Matrix4(), c = new THREE.Color();
    const petit = new THREE.IcosahedronGeometry(1, 0), v = new THREE.Vector3();
    return tables.map((table, k) => {
      const g = table.children[0].geometry, a = g.attributes;
      const lire = (attr, n) => Array.from({ length: attr.count * n }, (_, j) => attr.getComponent(Math.floor(j / n), j % n));
      const modele = { p: lire(a.position, 3), n: lire(a.normal, 3), u: lire(a.uv, 2), i: Array.from(g.index.array), c: [] };
      const couleur = (t, mat) => t.c.push(...c.toArray().map(x => Math.sqrt(Math.min(1, x / 3))), mat / 255);
      for (let j = 0; j < a.position.count; j++) {
        c.fromBufferAttribute(a.color, j);
        couleur(modele, a.aMat.array[j]);
      }
      const inv = table.matrixWorld.clone().invert();
      const garni = geo => {
        const t = structuredClone(modele);
        for (let j = k * 44; j < (k + 1) * 44; j++) {
          fruits.getMatrixAt(j, m);
          fruits.getColorAt(j, c);
          m.premultiply(inv);
          for (let i = 0; i < geo.attributes.position.count; i++) {
            t.i.push(t.p.length / 3);
            t.p.push(...v.fromBufferAttribute(geo.attributes.position, i).applyMatrix4(m).toArray());
            t.n.push(...v.fromBufferAttribute(geo.attributes.normal, i).transformDirection(m).toArray());
            t.u.push(geo.attributes.uv.getX(i), geo.attributes.uv.getY(i));
            couleur(t, 6);
          }
        }
        return t;
      };
      return { p: table.position.toArray(), angle: table.rotation.y, pres: garni(fruits.geometry), loin: garni(petit) };
    });
  });
}

if (process.argv[1]?.replaceAll('\\', '/') === RACINE + '/jeu/ville/outils/three/etals.mjs') {
  const fichier = new URL('./.etals.json', import.meta.url);
  writeFileSync(fichier, JSON.stringify(await fabriquer()));
  try {
    const r = spawnSync(process.execPath, ['outils/godot.mjs', 'script', 'res://ville/outils/three/etals.gd'], { cwd: RACINE, stdio: 'inherit' });
    process.exitCode = r.status ?? 1;
  } finally { unlinkSync(fichier); }
  process.exit(process.exitCode);
}
