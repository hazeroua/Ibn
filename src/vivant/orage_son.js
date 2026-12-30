/**
 * Ce que l'on entend de l'orage : la pluie sur la terre et les toits, les gouttières, le tonnerre qui se rapproche.
 * Fabriqué une fois, au premier coup de vent ; se branche sur la famille « ambiance » du moteur sonore, donc suit ses réglages.
 */
export function creerSonOrage(ctx) {
  let ac = null, bus = null, S = null, tonnerres = null, doux = 1;

  function tampon(secondes, voies, remplir) { const b = ac.createBuffer(voies, Math.floor(ac.sampleRate * secondes), ac.sampleRate); for (let v = 0; v < voies; v++) remplir(b.getChannelData(v), ac.sampleRate, v); return b; }
  /** Une nappe qui tourne : bruit, filtres, volume, côté. */
  function nappe(b, vite, filtres) {
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.playbackRate.value = vite; g.gain.value = 0; let n = s;
    for (const [type, f, q] of filtres) { const k = ac.createBiquadFilter(); k.type = type; k.frequency.value = f; k.Q.value = q; n = n.connect(k); } n.connect(g).connect(bus); s.start(0, Math.random() * 3); return g.gain;
  }
  function fabriquer() {
    const bruit = tampon(7.3, 2, (d) => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
    // Gouttes : des milliers de petits chocs, chacun sa force ; les plus gros sonnent comme sur une jarre
    const gouttes = tampon(9.1, 2, (d, sr) => { for (let n = 0; n < 5200; n++) { const i = Math.floor(Math.random() * (d.length - 900)), a = Math.random() ** 3 * 0.8, f = 1400 + Math.random() * 5200, t = 18 + Math.random() * 70; for (let k = 0; k < 420; k++) d[i + k] += a * Math.exp(-k / t) * Math.sin((k * f * 6.283) / sr); } });
    const plocs = tampon(11.7, 2, (d, sr) => { for (let n = 0; n < 60; n++) { const i = Math.floor(Math.random() * (d.length - 5000)), a = 0.2 + Math.random() * 0.5, f = 420 + Math.random() * 900; for (let k = 0; k < 4600; k++) d[i + k] += a * Math.exp(-k / 700) * Math.sin(((k * f) / sr) * 6.283 * (1 + k / 9000)); } });
    S = { souffle: nappe(bruit, 0.94, [['highpass', 700, 0.3], ['lowpass', 5200, 0.3]]), sourd: nappe(bruit, 0.61, [['lowpass', 420, 0.4]]), gouttes: nappe(gouttes, 1, [['lowpass', 7000, 0.3]]), filets: nappe(bruit, 1.13, [['bandpass', 2300, 0.8]]), plocs: nappe(plocs, 1, [['lowpass', 2600, 0.4]]) };
    // Tonnerres : un roulement fait de coups inégaux, du plus sec au plus long
    tonnerres = [5.5, 7.5, 9].map((duree, q) => tampon(duree, 2, (d, sr) => {
      const coups = Array.from({ length: 9 + q * 4 }, (_, i) => ({ t: i ? Math.random() ** 1.5 * duree * 0.7 : 0.02, a: i ? 0.25 + Math.random() * 0.6 : 1, l: 0.18 + Math.random() * 0.8 })); let b = 0, l = 0;
      for (let i = 0; i < d.length; i++) { const t = i / sr; let e = 0; if (i % 64 === 0) { for (const c of coups) if (t > c.t) e += c.a * Math.min(1, (t - c.t) / 0.02) * Math.exp(-(t - c.t) / c.l); l = e * Math.min(1, (duree - t) / 1.5); } b = b * 0.992 + (Math.random() * 2 - 1) * 0.12; d[i] = Math.tanh((b * 1.6 + (Math.random() * 2 - 1) * 0.10 * l) * l * 1.6); }
    }));
  }
  function tonner({ distance, force }) {
    if (!tonnerres) return; const t = ac.currentTime + Math.min(9, distance / 340), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner();
    s.buffer = tonnerres[distance < 700 ? 0 : distance < 2200 ? 1 : 2]; s.playbackRate.value = 0.85 + Math.random() * 0.25; f.type = 'lowpass'; f.frequency.value = 170 + 5200 * Math.exp(-distance / 750); g.gain.value = Math.min(1.1, 0.35 + force * 0.8) * doux; p.pan.value = (Math.random() - 0.5) * 0.9;
    s.connect(f).connect(g).connect(p).connect(bus); s.start(t); s.onended = () => p.disconnect();
  }
  ctx.evenements.on('eclair', tonner);
  let attente = 0;
  return {
    maj(dt) {
      if ((attente -= dt) > 0) return; attente = 0.2; const M = ctx.son?.moteur, m = ctx.meteo; if (!M) return;
      if (!S) { if (m.front < 0.3 && m.pluie < 0.02) return; ac = M.ac; bus = M.bus.ambiance; fabriquer(); }
      // La prière passe avant tout : l'orage se tient en retrait. Sous un toit, on n'entend plus que le sourd et les gouttières.
      doux += ((ctx.priere?.enCours ? 0.3 : 1) - doux) * 0.1; const p = m.pluie * doux, c = ctx.camera.position, abri = ctx.collisions.plafond(c.x, c.y, c.z) < 60 ? 1 : 0, t = ac.currentTime, w = m.valeurs, g = (n, v) => S[n].setTargetAtTime(v, t, 0.6);
      g('souffle', p * p * (abri ? 0.05 : 0.15)); g('sourd', p * (abri ? 0.34 : 0.22)); g('gouttes', p * (abri ? 0.10 : 0.26)); g('filets', Math.min(1, ctx.vivant?.eauQuiCoule ?? 0) * 0.05 * doux); g('plocs', Math.max(0, (ctx.vivant?.eauQuiCoule ?? 0) - p * 0.6) * 0.35 * doux + (w.pluie > 0.05 ? 0.05 : 0));
    },
  };
}
