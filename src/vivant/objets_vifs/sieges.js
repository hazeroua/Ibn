/**
 * S'asseoir sur ce qui est là. La touche X existe déjà (recit/assise.js) et assoit par terre : ici on cherche d'abord un vrai siège,
 * tabouret ou rebord à bonne hauteur (banc, margelle, marche), et l'on y pose le corps. Rien ne change pour l'histoire.
 */
import { amortirAngle } from '../../coeur/hasard.js';

const BAS = 0.24, HAUT = 0.72, FACES = 16;

export function creerSieges(ctx, choses) {
  const J = ctx.joueur, H = J.humain, C = ctx.collisions, siege = { ok: false, x: 0, z: 0, h: 0, a: 0 }, avant = H.maj; let assis = false, k = 0, tabouret = null;
  // Le corps se place sur le siège au moment de l'affichage seulement : pour les collisions, le joueur n'a pas bougé
  H.maj = function (dt, etat) {
    const veut = assis && etat.assis === true; k += ((veut ? 1 : 0) - k) * Math.min(1, dt * 6); if (k < 0.01) k = 0;
    if (k > 0) { const g = H.groupe, u = k * k * (3 - 2 * k); g.position.x += (siege.x - J.position.x) * u; g.position.z += (siege.z - J.position.z) * u; g.position.y += (siege.y - J.position.y) * u; } if (!veut) return avant.call(this, dt, etat);
    etat.assis = siege.h; avant.call(this, dt, etat); etat.assis = true;
  };
  function trouver() {
    const p = J.position; let m = 1e9; siege.ok = false; tabouret = null;
    for (const o of choses.liste) { if (!o.F.assise || choses.couche(o)) continue; const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < 1.3 && d < m) { m = d; tabouret = o; siege.ok = true; siege.x = o.x; siege.z = o.z; siege.y = choses.S.bas(o.i); siege.h = o.F.assise; siege.a = d > 0.3 ? Math.atan2(p.x - o.x, p.z - o.z) : J.angle; } }
    if (m < 0.95) return siege.ok;
    // Un rebord : le sol monte d'un coup, de la hauteur d'un genou, et l'on tient assis au-dessus
    for (let i = 0; i < FACES; i++) {
      const a = J.angle + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * ((Math.PI * 2) / FACES), s = Math.sin(a), c = Math.cos(a);
      for (let d = 0.2; d < 1.05; d += 0.08) {
        const h = C.sol(p.x + s * d, p.y, p.z + c * d, HAUT + 0.02) - p.y; if (h < BAS) continue; const n = d + 0.25 * Math.abs(((i + 1) >> 1) / FACES); if (h > HAUT || n >= m) break;
        const x = p.x + s * (d + 0.12), z = p.z + c * (d + 0.12); if (!C.libre(x, p.y + h + 0.05, z, 0.16, 0.8) || !C.libre(p.x + s * (d - 0.34), p.y + 0.05, p.z + c * (d - 0.34), 0.12, 0.4)) break;
        m = n; tabouret = null; siege.ok = true; siege.x = x; siege.z = z; siege.y = p.y; siege.h = h; siege.a = a + Math.PI; break;
      }
    }
    return siege.ok;
  }
  return {
    siege, trouver, get assis() { return assis; }, get sur() { return assis ? tabouret : null; },
    maj(dt) {
      const oui = J.etat === 'assis'; if (oui && !assis && k === 0) assis = trouver(); else if (!oui) assis = false;
      if (assis) J.angle = amortirAngle(J.angle, siege.a, 9, dt);
    },
  };
}
