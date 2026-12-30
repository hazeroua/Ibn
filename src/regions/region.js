/**
 * La région où l'on se trouve. Une page = une région : en changer, c'est enregistrer puis recharger la page derrière
 * l'écran de voyage. Ce fichier est lu avant tout le reste et ne dépend de rien ; il marche aussi sous Node.
 *
 *   ?region=fes l'impose ; sinon, celle de la sauvegarde ; sinon (et dans tous les tests) l'Ifriqiya.
 */
export const REGIONS = {
  ifriqiya: { id: 'ifriqiya', nom: 'Le pays de Tunis', ville: 'Tunis' },
  route: { id: 'route', nom: 'La route de l’ouest', ville: null },
  fes: { id: 'fes', nom: 'Le pays de Fès', ville: 'Fès' },
};
/**
 * L'histoire est mise de côté : le jeu s'ouvre sur Tunis, en balade libre. `true` la ramène entière (prologue, missions, films).
 * Chacune a sa sauvegarde ; celle de l'histoire n'est ni lue ni écrite tant que ceci vaut `false`.
 */
export const HISTOIRE = false;
export const CLE_PARTIE = HISTOIRE ? 'ibn.partie.v1' : 'ibn.balade.v1';

const connue = (id) => typeof id === 'string' && Object.hasOwn(REGIONS, id);

function trouver() {
  if (typeof location === 'undefined') return 'ifriqiya';
  const p = new URLSearchParams(location.search), voulue = p.get('region');
  if (connue(voulue)) return voulue;
  if (p.get('test') === '1') return 'ifriqiya';
  try { const r = JSON.parse(localStorage.getItem(CLE_PARTIE))?.region?.id; if (connue(r)) return r; } catch { /* pas de sauvegarde lisible */ }
  return 'ifriqiya';
}

export const REGION = trouver();
export const EN_IFRIQIYA = REGION === 'ifriqiya';
/** Adresse de la page pour une région, en gardant les réglages d'essai. */
export function adresse(region) {
  const p = new URLSearchParams(location.search);
  for (const c of ['x', 'z', 'angle', 'heure', 'region']) p.delete(c);
  if (p.get('test') === '1') p.set('region', region); // en jeu, c'est la sauvegarde qui dit où l'on est
  const q = p.toString();
  return location.pathname + (q ? '?' + q : '');
}
