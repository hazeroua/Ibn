// Une flûte de la bouche aux mains : l'embouchure reste aux lèvres, le tuyau vise le creux des deux paumes, quelle que soit la posture.
import { Quaternion, Vector3 } from 'three';

const BAS = new Vector3(0, -1, 0), g = new Vector3(), d = new Vector3(), q = new Quaternion();

/** À appeler à chaque image. H : l'humain ou null ; joue : vrai quand il souffle. */
export function tenirFlute(flute, H, joue) {
  flute.visible = !!H && joue; if (!flute.visible) return;
  const bouche = H.ancre('bouche'); if (flute.parent !== bouche) { bouche.add(flute); flute.position.set(0, -0.005, 0.012); }
  H.ancre('mainG').getWorldPosition(g); H.ancre('mainD').getWorldPosition(d); g.add(d).multiplyScalar(0.5);
  bouche.worldToLocal(g).sub(flute.position); if (g.lengthSq() < 0.004) return;
  flute.quaternion.slerp(q.setFromUnitVectors(BAS, g.normalize()), 0.35);
}
