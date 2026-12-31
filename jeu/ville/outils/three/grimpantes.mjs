import { writeFileSync } from 'node:fs';
import { textureFeuillage, CASES } from '../../../../src/coeur/feuillage.js';
import { creerEspeces } from '../../../../src/coeur/especes.js';

// Transcrit les deux dessins de feuillage.js en chemins pour le lecteur SVG de Godot.
// Les autres cases sont parcourues aussi, pour conserver la suite des tirages.
export function dessiner() {
  const origine = document.createElement, toile = origine('canvas'), muet = toile.getContext('2d');
  const dessins = { buisson: '', vigne: '' }, pile = [];
  let caseVue = '', chemin = '', x = 0, y = 0, angle = 0;
  const point = (a, b) => [x + a * Math.cos(angle) - b * Math.sin(angle), y + a * Math.sin(angle) + b * Math.cos(angle)].map(v => v.toFixed(3)).join(' ');
  const tracer = style => { if (caseVue) dessins[caseVue] += '<path d="' + chemin + '" ' + style + '/>'; };
  const g = {
    save() { pile.push([caseVue, x, y, angle]); },
    restore() { [caseVue, x, y, angle] = pile.pop(); },
    translate(a, b) {
      if (pile.length === 1) {
        caseVue = Object.keys(dessins).find(n => CASES[n][0] * 1024 === a + 3 && CASES[n][1] * 1536 === b + 3);
      } else { x += a; y += b; }
    },
    rotate(a) { angle += a; },
    beginPath() { chemin = ''; },
    moveTo(a, b) { chemin += 'M' + point(a, b); },
    lineTo(a, b) { chemin += 'L' + point(a, b); },
    quadraticCurveTo(a, b, c, d) { chemin += 'Q' + point(a, b) + ' ' + point(c, d); },
    fill() { tracer('fill="' + this.fillStyle + '"'); },
    stroke() { tracer('fill="none" stroke="' + this.strokeStyle + '" stroke-width="' + this.lineWidth + '"'); },
  };
  document.createElement = () => ({ getContext: () => new Proxy(g, { get: (o, k) => o[k] ?? muet[k] }) });
  try { textureFeuillage(); } finally { document.createElement = origine; }
  for (const n in dessins) {
    if (!dessins[n]) throw Error('Feuillage absent : ' + n);
    dessins[n] = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">' + dessins[n] + '</svg>';
  }
  return dessins;
}

export function ecrireGrimpantes(tunis, dessins, vers) {
  const modeles = creerEspeces(), plantes = [];
  for (const [nom, motif] of [['caprier', 'buisson'], ['lierre', 'vigne']]) {
    const g = modeles[nom], a = g.attributes, uv = Array.from(a.uv.array);
    for (let i = 0; i < uv.length; i++) uv[i] = (uv[i] - CASES[motif][i % 2]) * (i % 2 ? 6 : 4) + 3 / 256;
    const poses = tunis.arbres.listes.get(nom);
    plantes.push({ nom, poses, dessin: dessins[motif], uv, points: Array.from(a.position.array),
      normales: Array.from(a.normal.array), couleurs: Array.from(a.color.array), souplesse: Array.from(a.souplesse.array) });
  }
  writeFileSync(vers + 'grimpantes.json', JSON.stringify(plantes));
}
