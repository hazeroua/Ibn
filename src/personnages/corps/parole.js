// Parole : la bouche suit les syllabes du texte (voyelles plus ou moins ouvertes, lèvres jointes sur b, m et p,
// silences de la ponctuation), les sourcils appuient quelques mots. Sans texte, elle invente un babil crédible.
import { suivre } from './maths.js';

const OUVERTURE = new Float32Array(400), JOINT = new Uint8Array(400), SILENCE = new Float32Array(400);
const poser = (table, lettres, v) => { for (const c of lettres) table[c.charCodeAt(0)] = v; };
poser(OUVERTURE, 'aàâ', 1); poser(OUVERTURE, 'eéèêë', 0.62); poser(OUVERTURE, 'oôœ', 0.7); poser(OUVERTURE, 'iîïy', 0.36); poser(OUVERTURE, 'uùûü', 0.3);
poser(JOINT, 'bmp', 1); poser(SILENCE, ',', 0.2); poser(SILENCE, ';:—', 0.3); poser(SILENCE, '.!?…', 0.5);
const code = (t, i) => { let c = t.charCodeAt(i); if ((c > 64 && c < 91) || (c > 191 && c < 222 && c !== 215)) c += 32; return c < 400 ? c : c === 8212 ? 59 : c === 8230 ? 46 : 0; };
// Le tiret long et les points de suspension sortent de la table : `code` les ramène à « ; » et à « . ».

export class Parole {
  constructor(alea) { this.alea = alea; this.actif = false; this.texte = null; this.i = 0; this.rythme = 1; this.t = 0; this.d = 0; this.ampleur = 0; this.joint = 0; this.reste = 0; this.appui = 0; this.bouche = 0; this.levres = 0; this.sourcils = 0; this.effort = 0;
    this.lu = null; this.son = null; this.rang = 0; this.tete = 0; this.regard = 0; this.poitrine = 0; this.main = 0; }

  /** Dit un texte ; duree (s) facultative, sinon le débit naturel. `true` : parle sans texte jusqu'à taire(). */
  dire(texte, duree, lenteur = 1) {
    if (this.lu && !this.son.fini) return;                  // une vraie voix est en train de parler
    this.lu = null;
    this.actif = true; this.t = this.d = 0; this.i = 0; this.reste = 0; this.texte = typeof texte === 'string' && texte.length ? texte : null; this.rythme = 1 / lenteur;
    if (this.texte && duree > 0) { let s = 0; while (this.syllabe()) s += this.d; this.i = 0; this.d = 0; this.rythme *= duree / Math.max(0.1, s); }
  }
  taire() { this.actif = false; this.lu = null; }

  /** Suit une vraie prise : `lu` vient de audio/voix_lecture.js, `son.t` est l'instant entendu (négatif pendant le souffle). */
  suivreSon(lu, son) { this.lu = lu; this.son = son; this.rang = 0; this.actif = true; this.texte = null; this.reste = 0; }

  ecouter(dt) {
    const { lu, son } = this, t = son.t; if (son.fini || t >= lu.n * 0.01) { this.lu = null; this.actif = false; return; }
    let ouvre = 0, serre = 0, haut = 0, souffle = 0;
    if (t < lu.premier) {                                    // il inspire, la bouche s'ouvre, puis le mot
      const a = son.avance + lu.premier, u = a > 0.25 ? Math.min(1, Math.max(0, 1 + (t - lu.premier) / a)) : 0; souffle = Math.min(1, u * 1.25); ouvre = u > 0.5 ? 0.3 * (u - 0.5) * 2 : 0;
    } else {
      const x = Math.min(lu.n - 1.001, (t + 0.03) * 100), i = Math.floor(x), k = x - i;   // la bouche se forme juste avant le son
      ouvre = lu.ouvre[i] + (lu.ouvre[i + 1] - lu.ouvre[i]) * k; serre = lu.serre[i]; haut = lu.monte[i];
    }
    // Les syllabes qui portent : le sourcil juste avant, la main levée d'avance, tête et main qui tombent ensemble dessus
    const A = lu.accents; while (this.rang < A.length && t > Math.min(A[this.rang] + 0.32, this.rang + 1 < A.length ? Math.max(A[this.rang] + 0.06, A[this.rang + 1] - 0.24) : 1e9)) this.rang++;   // la suivante prend la main assez tôt
    let tete = 0, sourcil = 0, main = 0;
    if (this.rang < A.length) {
      const d = t - A[this.rang], f = lu.forts[this.rang], e = d + 0.07;   // e : avance qui rattrape le lissage de la tête
      if (e > -0.2) tete = f * (e < 0 ? 1 + e / 0.2 : Math.max(0, 1 - e / 0.32)); if (f > 0.75 && d > -0.3) sourcil = d < 0.05 ? (d + 0.3) / 0.35 : Math.max(0, 1 - (d - 0.05) / 0.27);
      if (d > -0.4) main = f * (d < -0.08 ? Math.sin(((d + 0.4) / 0.32) * 1.571) : d < 0.04 ? 1 - ((d + 0.08) / 0.12) * 1.25 : -0.25 * (1 - (d - 0.04) / 0.28));
    }
    this.bouche = suivre(this.bouche, ouvre, 38, dt); this.levres = suivre(this.levres, serre * 0.8, 45, dt);
    this.sourcils = suivre(this.sourcils, 0.5 * sourcil + 0.4 * Math.max(0, haut), 11, dt); this.effort = suivre(this.effort, 0.12 + 0.2 * ouvre, 3, dt);
    this.tete = suivre(this.tete, 0.05 * tete - 0.045 * haut - 0.03 * souffle, 14, dt); this.regard = suivre(this.regard, -0.35 * Math.max(0, -haut - 0.25), 4, dt);
    this.poitrine = suivre(this.poitrine, souffle, souffle ? 9 : 2.2, dt); this.main = suivre(this.main, main, 24, dt);
  }
  /** Tout ce que la voix a levé redescend. */
  retomber(dt) { if (!this.tete && !this.main && !this.regard && !this.poitrine) return; const k = Math.exp(-5 * dt); this.tete *= k; this.main *= k; this.regard *= k; this.poitrine *= k; if (Math.abs(this.tete) + Math.abs(this.main) + Math.abs(this.regard) + this.poitrine < 1e-3) this.tete = this.main = this.regard = this.poitrine = 0; }

  /** Prépare la syllabe suivante ; faux quand le texte est fini. */
  syllabe() {
    this.t = 0; this.joint = 0; this.ampleur = 0; const k = this.rythme;
    if (!this.texte) {
      if (this.reste <= 0) { this.reste = 4 + Math.floor(this.alea() * 11); this.d = (0.25 + 0.45 * this.alea()) * k; this.appui = 0; return true; }
      this.reste--; this.ampleur = 0.3 + 0.7 * this.alea(); this.joint = this.alea() < 0.24 ? 1 : 0; this.d = (0.13 + 0.09 * this.alea()) * k; this.appui = this.alea() < 0.12 ? 1 : this.appui * 0.6; return true;
    }
    const n = this.texte.length; let consonnes = 0;
    while (this.i < n) {
      const c = code(this.texte, this.i++);
      if (SILENCE[c]) { if (consonnes || c === 46) while (this.i < n && SILENCE[code(this.texte, this.i)]) this.i++; this.d = SILENCE[c] * k; this.appui = c === 63 ? 1 : 0; return true; }
      if (JOINT[c]) this.joint = 1;
      if (OUVERTURE[c]) {
        // Voyelles qui se suivent (« ou », « eau », « ai ») : un seul son.
        let a = OUVERTURE[c]; while (this.i < n && OUVERTURE[code(this.texte, this.i)]) a = Math.min(a, OUVERTURE[code(this.texte, this.i++)] + 0.15);
        const suite = this.i < n ? code(this.texte, this.i) : 0, muet = c === 101 && (suite === 32 || !suite || SILENCE[suite]) && consonnes > 0; // e muet en fin de mot
        this.ampleur = muet ? 0.12 : a; this.d = ((muet ? 0.07 : 0.13) + 0.028 * Math.min(3, consonnes)) * k;
        this.appui = !muet && consonnes > 1 && a > 0.6 && this.alea() < 0.35 ? 1 : this.appui * 0.6; return true;
      }
      if (c > 96) consonnes++;
    }
    return false;
  }

  avancer(dt) {
    if (this.lu) { this.ecouter(dt); if (this.lu) return; }
    this.retomber(dt);
    let ouvre = 0, serre = 0;
    if (this.actif) {
      this.t += dt;
      while (this.t >= this.d) { const trop = this.t - this.d; if (!this.syllabe()) { this.actif = false; this.appui = 0; break; } this.t = trop; }
      if (this.actif && this.ampleur) {
        const s = this.t / this.d, u = this.joint ? Math.max(0, (s - 0.28) / 0.72) : s;
        if (this.joint && s < 0.28) serre = 0.75; else ouvre = (0.18 + 0.82 * Math.sin(Math.PI * u)) * this.ampleur;
      }
    }
    this.bouche = suivre(this.bouche, ouvre, 26, dt); this.levres = suivre(this.levres, serre, 34, dt);
    this.sourcils = suivre(this.sourcils, this.actif ? 0.55 * this.appui : 0, this.appui > 0.5 ? 9 : 2.5, dt);
    this.effort = suivre(this.effort, this.actif ? 0.12 + 0.2 * this.ampleur : 0, 3, dt);
  }
}
