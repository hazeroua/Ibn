/** Ce qui s'affiche pendant qu'on joue : presque rien, et toujours lisible. */
import { creer, etoile, viseur, tracerEtoile, toile } from './ornements.js';
import { tr, rtl, deuxPoints, citer } from '../langue/langue.js';

/** En arabe, quatre mots entiers : jamais de lettre seule. */
const CARDINAUX_AR = [['شمال', 0], ['شرق', 90], ['جنوب', 180], ['غرب', 270]];
const toucheHtml = (t) => `<span class="touches">${t.split(' ').map((k) => `<span class="touche">${tr(k)}</span>`).join('')}</span>`;
const CARDINAUX = [['N', 0], ['NE', 45], ['E', 90], ['SE', 135], ['S', 180], ['SO', 225], ['O', 270], ['NO', 315]];

/** @param {{sait(t:string):boolean}} appris touches déjà connues, qu'on ne rappelle plus */
export function creerHud(ctx, racine, appris) {
  const hud = creer('div', 'couche hud');
  const boussole = toile(1104, 110); boussole.className = 'boussole';
  const objectif = creer('div', 'objectif cache', `<div class="mission">${etoile}<span></span></div><div class="quoi"></div><div class="detail"></div><div class="preuves"></div>`);
  const invite = creer('div', 'invite cache', '<span class="touche">E</span><span class="mot"></span>');
  const aide = creer('div', 'aide cache');
  const souffle = creer('div', 'souffle cache', '<i></i>');
  const rumeur = creer('div', 'rumeur cache'), encre = creer('div', 'encre');
  hud.append(boussole, objectif, invite, aide, souffle, rumeur, encre);
  const obs = creer('div', 'couche observation cache', `<canvas class="marques"></canvas><div class="viseur">${viseur}</div><div class="texte"><div class="compte"></div><div class="mot"></div><div class="jauge"><i></i></div></div>`);
  racine.append(hud, obs);

  const gb = boussole.getContext('2d'), marques = obs.querySelector('.marques'), gm = marques.getContext('2d');
  const qMission = objectif.querySelector('.mission span'), qQuoi = objectif.querySelector('.quoi'), qDetail = objectif.querySelector('.detail'), qPreuves = objectif.querySelector('.preuves');
  const qInvite = invite.querySelector('.mot'), qTouche = invite.querySelector('.touche');
  const qCompte = obs.querySelector('.compte'), qMot = obs.querySelector('.texte .mot'), qJauge = obs.querySelector('.jauge'), qPlein = qJauge.querySelector('i');
  let minuterie = 0, minAide = 0, minRumeur = 0, inviteActuelle = '', dernierAngle = 99, tic = 0, observe = false, detailActuel = '';
  const lignes = []; let trace = null, tTrace = 0, tenueTrace = 0;

  /** Boussole : un ruban gradué, l'étoile d'or marque l'objectif. */
  function dessinerBoussole(cap, reperes, px, pz) {
    const g = gb, L = 1104, m = L / 2, champ = 150, parDeg = L / champ;
    g.clearRect(0, 0, L, 110);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 7;
    const alpha = (x) => Math.max(0, Math.min(1, 1.12 - Math.pow(Math.abs(x - m) / m, 2) * 1.15));
    const ecart = (a) => { let d = a - cap; while (d > 180) d -= 360; while (d < -180) d += 360; return d; };
    for (let a = 0; a < 360; a += 15) {
      const d = ecart(a), x = m + d * parDeg; if (Math.abs(d) > champ / 2) continue;
      const car = (rtl() ? CARDINAUX_AR : CARDINAUX).find((c) => c[1] === a);
      g.globalAlpha = alpha(x);
      if (car) { const grand = car[0].length === 1 || rtl(); g.fillStyle = a === 0 ? '#f2b63a' : '#fbf0d6'; g.font = `700 ${grand ? 35 : 23}px Amiri`; g.fillText(car[0], x, 27); }
      else { g.strokeStyle = '#fbf0d6'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 22); g.lineTo(x, 33); g.stroke(); }
    }
    const f = g.createLinearGradient(0, 0, L, 0); f.addColorStop(0, '#f0cf8600'); f.addColorStop(0.5, '#f0cf86'); f.addColorStop(1, '#f0cf8600');
    g.globalAlpha = 0.9; g.fillStyle = f; g.fillRect(0, 50, L, 2.4);
    g.fillStyle = '#f0cf86'; g.beginPath(); g.moveTo(m - 7, 49); g.lineTo(m + 7, 49); g.lineTo(m, 57); g.fill();
    for (const r of reperes) {
      const dx = r.x - px, dz = r.z - pz, dist = Math.hypot(dx, dz);
      const d = ecart((Math.atan2(dx, -dz) * 180) / Math.PI), bord = champ / 2 - 5, coince = Math.abs(d) > bord, x = m + Math.max(-bord, Math.min(bord, d)) * parDeg;
      if (r.type !== 'objectif') {
        if (coince || dist > (r.portee || 500)) continue;
        g.globalAlpha = alpha(x) * 0.85; g.fillStyle = r.type === 'cheval' ? '#d08a56' : '#8fd0c4'; g.save(); g.translate(x, 74); g.rotate(Math.PI / 4); g.fillRect(-5.5, -5.5, 11, 11); g.restore();
        continue;
      }
      g.globalAlpha = coince ? 0.75 : 1; g.fillStyle = '#f2b63a'; tracerEtoile(g, x, 74, 13); g.fill();
      if (dist > 6) { g.font = '700 22px Amiri'; g.fillStyle = '#fbf0d6'; g.fillText(tr(dist > 950 ? `${(dist / 1000).toFixed(1).replace('.', ',')} km` : `${Math.round(dist / 5) * 5} m`), Math.max(40, Math.min(L - 40, x)), 99); }
    }
    g.globalAlpha = 1; g.shadowBlur = 0;
  }

  return {
    element: hud,
    /** @param {string|null} texte @param {{mission?:string, detail?:string, preuves?:{nom:string, faite:boolean}[]}} o */
    objectif(texte, o = {}) {
      clearTimeout(minuterie);
      if (!texte) { objectif.classList.add('cache'); return; }
      texte = tr(texte); const neuf = texte !== qQuoi.textContent;
      if (o.mission !== undefined) qMission.textContent = tr(o.mission || '');
      qQuoi.textContent = texte;
      detailActuel = o.detail || ''; qDetail.textContent = tr(detailActuel);
      qPreuves.innerHTML = (o.preuves || []).map((p) => `<div class="${p.faite ? 'faite' : ''}">${etoile}${tr(p.nom)}</div>`).join('');
      objectif.classList.remove('cache', 'discret');
      if (neuf) { objectif.classList.add('neuf'); setTimeout(() => objectif.classList.remove('neuf'), 700); if (ctx.son) ctx.son.jouer('objectif'); }
      minuterie = setTimeout(() => objectif.classList.add('discret'), 9000);
    },
    detail(texte) { if (texte !== detailActuel) { detailActuel = texte || ''; qDetail.textContent = tr(detailActuel); } },
    /** Invite d'action ; null pour l'effacer. Peut être appelée à chaque image. */
    invite(texte, touche = 'E') {
      const cle = texte ? touche + texte : '';
      if (cle === inviteActuelle) return;
      inviteActuelle = cle;
      if (!texte) { invite.classList.add('cache'); return; }
      qTouche.textContent = tr(touche); qTouche.style.display = appris.sait(touche) ? 'none' : ''; qInvite.textContent = tr(texte); invite.classList.remove('cache');
    },
    /** Rappel de commandes en bas à droite : [['Maj', 'courir'], …]. */
    aide(liste, duree = 9) {
      clearTimeout(minAide);
      if (liste) liste = liste.filter(([t]) => !appris.sait(t));
      if (!liste?.length) { aide.classList.add('cache'); return; }
      aide.innerHTML = liste.map(([t, m]) => `<div>${tr(m)}${toucheHtml(t)}</div>`).join('');
      aide.classList.remove('cache');
      minAide = setTimeout(() => aide.classList.add('cache'), duree * 1000);
    },
    rumeur(qui, texte, duree) {
      clearTimeout(minRumeur);
      rumeur.innerHTML = ''; const b = creer('b'); b.textContent = qui + deuxPoints(); rumeur.append(b, citer(texte));
      rumeur.classList.remove('cache'); hud.style.setProperty('--dit', rumeur.offsetHeight + 'px'); // l'invite passe au-dessus, même d'une longue réplique
      minRumeur = setTimeout(() => rumeur.classList.add('cache'), (duree || 2 + texte.length * 0.055) * 1000);
    },
    /** Une ligne d'encre : elle s'écrit, on la lit, elle s'efface. Jamais deux à la fois. */
    encre(texte, sous = '') { lignes.push([tr(texte), tr(sous)]); },
    /** Assis à regarder : l'écran se vide, seules les pensées restent. */
    contempler(b) { hud.classList.toggle('contemple', b); },
    /** Efface l'habillage le temps d'une conversation. */
    discret(b) { for (const e of [objectif, aide, boussole, souffle, invite, rumeur, encre]) e.style.visibility = b ? 'hidden' : ''; },
    /** Mode observation. `null` pour sortir. marques : [{x, y}] en pixels d'écran. */
    observation(o) {
      if (!o) { if (observe) { observe = false; obs.classList.add('cache'); } return; }
      if (!observe) { observe = true; obs.classList.remove('cache'); }
      const c = o.compte === undefined ? '' : `${o.compte}${o.total ? ` / ${o.total}` : ''}`;
      if (qCompte.textContent !== c) qCompte.textContent = c;
      const mot = tr(o.texte || ''); if (qMot.textContent !== mot) qMot.textContent = mot;
      qJauge.style.opacity = o.progres ? 1 : 0; qPlein.style.transform = `scaleX(${o.progres || 0})`;
      const l = innerWidth, h = innerHeight;
      if (marques.width !== l || marques.height !== h) { marques.width = l; marques.height = h; } else gm.clearRect(0, 0, l, h);
      if (o.marques) for (const m of o.marques) { gm.fillStyle = m.neuve ? '#fff3cf' : '#f2b63a'; gm.strokeStyle = '#2b1d12aa'; gm.lineWidth = 1.5; tracerEtoile(gm, m.x, m.y, (m.neuve ? 13 : 8) * (h / 1080)); gm.fill(); gm.stroke(); }
    },
    visible(b) { hud.classList.toggle('cache', !b); },
    /** Une action à la touche E est-elle proposée ? */
    get invitee() { return inviteActuelle.startsWith('E'); },
    /** Rafraîchit boussole, ligne d'encre et souffle du cheval. */
    maj(dt) {
      const libre = !hud.classList.contains('cache') && encre.style.visibility !== 'hidden' && !ctx.interface?.ouvert;
      if (trace) { if (libre && (tTrace += dt) > tenueTrace) { trace.classList.add('part'); const t = trace; trace = null; tTrace = -1.4; setTimeout(() => t.remove(), 1600); } } else if (lignes.length && libre && (tTrace = Math.min(0, tTrace + dt)) === 0) {
        const [texte, sous] = lignes.shift(); trace = creer('div', 'ligne-encre', '<p></p><small></small>'); trace.firstChild.textContent = texte; trace.lastChild.textContent = sous;
        trace.style.setProperty('--d', `${(0.5 + texte.length * 0.026).toFixed(2)}s`); tenueTrace = 3.4 + (texte.length + sous.length) * 0.062; encre.append(trace);
      }
      tic += dt; if (tic < 0.033) return; tic = 0;
      const j = ctx.joueur, cam = ctx.camera; if (!j || !cam || hud.classList.contains('cache')) return;
      const e = cam.matrixWorld.elements, cap = (Math.atan2(-e[8], e[10]) * 180) / Math.PI;
      const reperes = (ctx.recit && ctx.recit.reperes) || [];
      const cle = cap + j.position.x * 0.7 + j.position.z * 1.3 + reperes.length * 1000 + (reperes[0] ? reperes[0].x + reperes[0].z : 0);
      if (Math.abs(cle - dernierAngle) > 0.02) { dernierAngle = cle; dessinerBoussole(cap, reperes, j.position.x, j.position.z); }
      const end = j.aCheval && ctx.cheval ? ctx.cheval.endurance : 1;
      souffle.classList.toggle('cache', !(end < 0.985));
      if (end < 1) souffle.firstChild.style.transform = `scaleX(${Math.max(0, end)})`;
    },
  };
}
