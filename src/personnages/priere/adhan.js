// Ce qu'on entend pendant l'appel et la prière : la ville qui se tait, et rien de fabriqué. Aucune voix de synthèse, aucune mélodie, aucune musique.
// Si un vrai enregistrement est déposé dans ressources/sons/adhan/ (voir LISEZ-MOI.md), il part du minaret, avec la distance et l'écho.
import { MINARET } from './muezzin.js';

const DOSSIER = new URL('../../../ressources/sons/adhan/', import.meta.url), PORTEE = 900, MURMURE = 0.3;
/** Bruits d'ouvrage et de fête qui s'arrêtent. */
const TUS = new Set(['marteau', 'mains', 'danse']);
/** Thèmes du récit qui passent quand même : la prière attend la fin de ces scènes, elle ne les coupe pas. */
const RECIT = new Set(['toits', 'tension', 'emotion', 'titre']);

/** @param {object} ctx @param {() => object|null} lireMoteur moteur audio, créé au premier geste du joueur */
export function brancherAdhan(ctx, lireMoteur) {
  let liste = null, calme = false, voulue, greffe = null, musique = null, ambiance = 0.8, voix = null, minuterie = 0;
  const tampons = new Map();
  fetch(new URL('index.json', DOSSIER)).then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then((l) => { liste = l; });

  /** Pose un filtre sur le moteur et sur la musique, une seule fois. */
  function greffer() {
    const m = lireMoteur(), son = ctx.son;
    if (m && greffe !== m) { greffe = m; const jouer = m.jouer, volume = m.volume; m.jouer = (n, o) => (calme && TUS.has(n) ? false : jouer(n, o)); m.volume = (q, v) => { if (q === 'ambiance') { ambiance = v; if (calme) v *= MURMURE; } return volume(q, v); }; m.baisser = (v) => volume('ambiance', v); }
    if (son && !musique) { musique = son.musique; son.musique = (n, f) => { if (calme && !RECIT.has(n)) { voulue = n; return; } musique(n, f); }; }
    return m;
  }
  const pres = () => { const p = ctx.joueur?.position; return !!p && Math.hypot(p.x, p.z) < 260; };
  function taire() {
    if (calme || !pres()) return; const m = greffer(); voulue = ctx.son?.theme ?? undefined; calme = true; musique?.(null, 3); m?.morceaux?.arreter(3); let k = 1;
    clearInterval(minuterie); minuterie = setInterval(() => { k = Math.max(MURMURE, k - 0.05); m?.baisser?.(ambiance * k); if (k <= MURMURE) clearInterval(minuterie); }, 200); // les voix tombent peu à peu
  }
  function rendre() {
    if (!calme) return; calme = false; const m = lireMoteur(); let k = MURMURE; clearInterval(minuterie); minuterie = setInterval(() => { k = Math.min(1, k + 0.02); m?.baisser?.(ambiance * k); if (k >= 1) clearInterval(minuterie); }, 200);
    if (voulue && ctx.son && !ctx.son.theme) musique(voulue); voulue = undefined;
  }

  async function lireVoix(nom) {
    const m = lireMoteur(), f = liste?.[nom] || liste?.defaut; if (!m || !f || !pres()) return; let b = tampons.get(f);
    if (!b) { try { const r = await fetch(new URL(f, DOSSIER)); if (!r.ok) return; b = await m.ac.decodeAudioData(await r.arrayBuffer()); tampons.set(f, b); } catch (e) { console.warn('Appel à la prière : enregistrement illisible,', f, e.message); return; } }
    if (!calme) return; const ac = m.ac, s = ac.createBufferSource(), air = ac.createBiquadFilter(), g = ac.createGain(), cote = ac.createStereoPanner(), echo = ac.createGain(), retard = ac.createDelay(2), reste = ac.createGain();
    s.buffer = b; air.type = 'lowpass'; g.gain.value = 0; retard.delayTime.value = 0.34; reste.gain.value = 0.22; s.connect(air).connect(g).connect(cote).connect(ac.destination); g.connect(echo); echo.connect(retard).connect(reste).connect(ac.destination); reste.connect(retard);
    const placer = () => {
      const c = ctx.camera, e = c.matrixWorld.elements, dx = MINARET.x - c.position.x, dy = MINARET.y - c.position.y, dz = MINARET.z - c.position.z, d = Math.hypot(dx, dy, dz), t = ac.currentTime, l = Math.hypot(dx, dz) || 1, fort = ctx.enPause || document.hidden ? 0 : Math.max(0, 1 - d / PORTEE) / (1 + (d / 85) ** 1.2) * ambiance;
      g.gain.setTargetAtTime(fort, t, 0.2); echo.gain.setTargetAtTime(0.25 + 0.6 * Math.min(1, d / 160), t, 0.3); air.frequency.setTargetAtTime(700 + 11000 * Math.exp(-d / 130), t, 0.3); cote.pan.setTargetAtTime(Math.max(-0.8, Math.min(0.8, (dx * e[0] + dz * e[2]) / l)), t, 0.2);
    };
    placer(); const suivi = setInterval(placer, 150); voix?.stop(); voix = s; s.onended = () => { clearInterval(suivi); if (voix === s) voix = null; setTimeout(() => { reste.disconnect(); cote.disconnect(); }, 3000); }; s.start(); ctx.priere?.allonger?.(b.duration);
  }

  ctx.evenements?.on('priere', (e) => { if (e.etape === 'appel') { taire(); lireVoix(e.nom); } else if (e.etape === 'debut') taire(); else if (e.etape === 'fin') rendre(); });
  return { get calme() { return calme; }, get voix() { return !!voix; }, taire, rendre };
}
