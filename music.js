/* =========================================================
   Ritual — música generativa
   Compone música ambiental en tiempo real con Web Audio:
   no usa archivos y nunca se repite igual. Cada escenario
   tiene su propio estilo (escala, tempo, instrumentos y
   ambiente: fuego, lluvia, olas, viento, pájaros…).
   ========================================================= */
"use strict";

const GenMusic = (() => {
  // Notas MIDI → Hz
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  const STYLES = {
    embers:    { bpm: 62, root: 50, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 3, 4], lead: "bell", pad: "warm", amb: "fire", density: 0.45 },
    volcano:   { bpm: 56, root: 45, scale: [0, 1, 3, 5, 7, 8, 10], prog: [0, 1, 0, 6], lead: "pluck", pad: "dark", amb: "fire", drum: "taiko", density: 0.35 },
    sakura:    { bpm: 66, root: 57, scale: [0, 1, 5, 7, 8], prog: [0, 3, 0, 4], lead: "koto", pad: "soft", amb: "wind", density: 0.5 },
    moon:      { bpm: 84, root: 52, scale: [0, 2, 3, 5, 7, 8, 11], prog: [0, 5, 3, 4], lead: "musicbox", pad: "dark", amb: "night", meter: 3, density: 0.6 },
    storm:     { bpm: 58, root: 50, scale: [0, 2, 3, 5, 7, 9, 10], prog: [0, 6, 5, 4], lead: "bell", pad: "dark", amb: "rain", thunder: true, density: 0.3 },
    clockwork: { bpm: 92, root: 55, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 4, 5, 3], lead: "musicbox", pad: "soft", amb: "none", tick: true, density: 0.7 },
    aurora:    { bpm: 54, root: 53, scale: [0, 2, 4, 6, 7, 9, 11], prog: [0, 1, 4, 0], lead: "glass", pad: "shimmer", amb: "wind", density: 0.35 },
    ocean:     { bpm: 52, root: 51, scale: [0, 2, 4, 7, 9], prog: [0, 3, 4, 3], lead: "glass", pad: "soft", amb: "waves", whale: true, density: 0.3 },
    forest:    { bpm: 70, root: 55, scale: [0, 2, 4, 5, 7, 9, 10], prog: [0, 3, 6, 0], lead: "flute", pad: "soft", amb: "wind", birds: true, density: 0.5 },
    cosmos:    { bpm: 76, root: 45, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 2, 6], lead: "synth", pad: "shimmer", amb: "none", arp: true, density: 0.8 },
  };

  let ctx = null, master = null, wet = null, style = null, styleName = "", timer = 0, nextTime = 0, step = 0, lastNote = 0, ambNode = null, volume = 0.18, playing = false;

  function ensure() {
    if (ctx) return ctx;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
    // eco suave como "reverb"
    wet = ctx.createGain(); wet.gain.value = 0.35;
    const d1 = ctx.createDelay(1), d2 = ctx.createDelay(1), fb = ctx.createGain(), lp = ctx.createBiquadFilter();
    d1.delayTime.value = 0.29; d2.delayTime.value = 0.43; fb.gain.value = 0.42; lp.type = "lowpass"; lp.frequency.value = 2600;
    wet.connect(d1); d1.connect(lp); lp.connect(d2); d2.connect(fb); fb.connect(d1); lp.connect(master); d2.connect(master);
    return ctx;
  }

  function out(node, dry = 1, send = 0.4) {
    const g = ctx.createGain(); g.gain.value = dry; node.connect(g); g.connect(master);
    const s = ctx.createGain(); s.gain.value = send; node.connect(s); s.connect(wet);
  }

  function env(g, t, a, peak, dur, rel) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.setTargetAtTime(0.0001, t + a + dur, rel);
  }

  function voice(type, freq, t, len) {
    const g = ctx.createGain();
    const o = ctx.createOscillator();
    let o2 = null, f = null;
    switch (type) {
      case "bell":
        o.type = "sine"; o.frequency.value = freq;
        o2 = ctx.createOscillator(); o2.type = "sine"; o2.frequency.value = freq * 2.76;
        env(g, t, 0.005, 0.09, 0.05, len * 0.6); break;
      case "musicbox":
        o.type = "sine"; o.frequency.value = freq * 2;
        o2 = ctx.createOscillator(); o2.type = "triangle"; o2.frequency.value = freq * 4;
        env(g, t, 0.002, 0.07, 0.02, 0.5); break;
      case "pluck": case "koto":
        o.type = type === "koto" ? "triangle" : "sawtooth"; o.frequency.value = freq;
        f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(type === "koto" ? 3200 : 1800, t); f.frequency.exponentialRampToValueAtTime(300, t + 0.5);
        env(g, t, 0.003, type === "koto" ? 0.12 : 0.08, 0.02, 0.35); break;
      case "glass":
        o.type = "sine"; o.frequency.value = freq * 2;
        o2 = ctx.createOscillator(); o2.type = "sine"; o2.frequency.value = freq * 3.01;
        env(g, t, 0.04, 0.05, 0.2, len * 0.8); break;
      case "flute": {
        o.type = "sine"; o.frequency.value = freq * 2;
        const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5; lg.gain.value = freq * 0.012;
        lfo.connect(lg).connect(o.frequency); lfo.start(t); lfo.stop(t + len + 1);
        env(g, t, 0.08, 0.06, len * 0.6, 0.2); break;
      }
      case "synth":
        o.type = "square"; o.frequency.value = freq;
        f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(400, t + 0.25); f.Q.value = 6;
        env(g, t, 0.004, 0.035, 0.04, 0.18); break;
      default:
        o.type = "sine"; o.frequency.value = freq; env(g, t, 0.01, 0.06, 0.1, 0.4);
    }
    if (f) { o.connect(f); f.connect(g); } else o.connect(g);
    if (o2) { const g2 = ctx.createGain(); g2.gain.value = 0.35; o2.connect(g2).connect(g); o2.start(t); o2.stop(t + len + 3); }
    out(g, 1, 0.5);
    o.start(t); o.stop(t + len + 3);
  }

  function pad(chord, t, len) {
    const kind = style.pad;
    chord.forEach((m, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      o.type = kind === "warm" || kind === "dark" ? "sawtooth" : "triangle";
      o.frequency.value = hz(m); o.detune.value = (i - 1) * 6;
      f.type = "lowpass"; f.frequency.value = kind === "dark" ? 600 : kind === "shimmer" ? 2600 : 1200;
      const peak = (kind === "shimmer" ? 0.022 : 0.03) / chord.length * 2.2;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + len * 0.35);
      g.gain.linearRampToValueAtTime(0.0001, t + len * 1.05);
      o.connect(f).connect(g); out(g, 1, 0.6);
      o.start(t); o.stop(t + len * 1.1);
    });
  }

  function noiseBuffer() {
    const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  function startAmbience() {
    stopAmbience();
    const kind = style.amb;
    if (!kind || kind === "none" || kind === "night") return;
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(); src.loop = true;
    const f = ctx.createBiquadFilter(), g = ctx.createGain();
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    if (kind === "rain") { f.type = "bandpass"; f.frequency.value = 2400; f.Q.value = 0.4; g.gain.value = 0.05; lfo.frequency.value = 0.1; lg.gain.value = 0.01; }
    if (kind === "wind") { f.type = "bandpass"; f.frequency.value = 600; f.Q.value = 1.2; g.gain.value = 0.025; lfo.frequency.value = 0.07; lg.gain.value = 300; }
    if (kind === "waves") { f.type = "lowpass"; f.frequency.value = 500; g.gain.value = 0.02; lfo.frequency.value = 0.09; lg.gain.value = 0.03; }
    if (kind === "fire") { f.type = "highpass"; f.frequency.value = 1800; g.gain.value = 0.008; lfo.frequency.value = 0.3; lg.gain.value = 0.004; }
    lfo.connect(lg);
    if (kind === "wind") lg.connect(f.frequency); else lg.connect(g.gain);
    src.connect(f).connect(g).connect(master);
    src.start(); lfo.start();
    ambNode = { src, lfo };
  }
  function stopAmbience() {
    if (!ambNode) return;
    try { ambNode.src.stop(); ambNode.lfo.stop(); } catch (_) {}
    ambNode = null;
  }

  function crackle(t) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer();
    const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 3000;
    env(g, t, 0.001, 0.05 + Math.random() * 0.05, 0.005, 0.02);
    src.connect(f).connect(g).connect(master); src.start(t, Math.random()); src.stop(t + 0.1);
  }
  function thud(t, freq = 70, vol = 0.25) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(freq * 2, t); o.frequency.exponentialRampToValueAtTime(freq, t + 0.12);
    env(g, t, 0.005, vol, 0.05, 0.25); o.connect(g); out(g, 1, 0.3); o.start(t); o.stop(t + 1.2);
  }
  function tick(t, accent) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "square"; o.frequency.value = accent ? 2400 : 1800;
    env(g, t, 0.001, 0.015, 0.003, 0.01); o.connect(g).connect(master); o.start(t); o.stop(t + 0.05);
  }
  function thunder(t) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer();
    const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = "lowpass"; f.frequency.value = 180;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 4);
    src.connect(f).connect(g).connect(master); src.start(t); src.stop(t + 4.2);
  }
  function bird(t) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine";
    const base = 2600 + Math.random() * 1400;
    for (let i = 0; i < 3; i++) { o.frequency.setValueAtTime(base, t + i * 0.09); o.frequency.exponentialRampToValueAtTime(base * 1.4, t + i * 0.09 + 0.06); }
    env(g, t, 0.005, 0.02, 0.25, 0.05); o.connect(g); out(g, 1, 0.4); o.start(t); o.stop(t + 0.6);
  }
  function whale(t) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine";
    o.frequency.setValueAtTime(180, t); o.frequency.linearRampToValueAtTime(320, t + 1.6); o.frequency.linearRampToValueAtTime(140, t + 3.5);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.03, t + 1); g.gain.linearRampToValueAtTime(0.0001, t + 3.6);
    o.connect(g); out(g, 0.6, 0.9); o.start(t); o.stop(t + 3.8);
  }

  function chordFor(degree) {
    const sc = style.scale, n = sc.length;
    const note = (d) => style.root + sc[((d % n) + n) % n] + 12 * Math.floor(d / n);
    return [note(degree) - 12, note(degree + 2) - 12, note(degree + 4) - 12];
  }

  function schedule() {
    const beat = 60 / style.bpm, meter = style.meter || 4, bar = beat * meter;
    while (nextTime < ctx.currentTime + 0.6) {
      const t = nextTime, inBar = step % meter, barIdx = Math.floor(step / meter);
      const degree = style.prog[barIdx % style.prog.length];
      if (inBar === 0 && barIdx % 2 === 0) pad(chordFor(degree), t, bar * 2);
      if (inBar === 0) thud(t, hz(style.root - 24 + style.scale[degree % style.scale.length]), style.drum === "taiko" ? 0.3 : 0.06);
      if (style.drum === "taiko" && inBar === 2 && Math.random() < 0.5) thud(t, 60, 0.18);
      if (style.tick) tick(t, inBar === 0);
      if (style.amb === "fire") for (let i = 0; i < 3; i++) if (Math.random() < 0.5) crackle(t + Math.random() * beat);
      // melodía: paseo aleatorio por la escala
      const subdiv = style.arp ? 2 : 1;
      for (let s = 0; s < subdiv; s++) {
        if (Math.random() < style.density) {
          if (style.arp) lastNote = (degree + [0, 2, 4, 7][(step * 2 + s) % 4]);
          else lastNote = Math.max(-2, Math.min(11, lastNote + [-2, -1, 1, 2, 0, 3, -3][Math.floor(Math.random() * 7)]));
          const sc = style.scale, n = sc.length;
          const m = style.root + 12 + sc[((lastNote % n) + n) % n] + 12 * Math.floor(lastNote / n);
          voice(style.lead, hz(m), t + (s * beat) / subdiv, beat * 1.5);
        }
      }
      if (style.thunder && Math.random() < 0.012) thunder(t);
      if (style.birds && Math.random() < 0.06) bird(t + Math.random() * beat);
      if (style.whale && Math.random() < 0.015) whale(t);
      if (style.amb === "night" && Math.random() < 0.04) bird(t);
      nextTime += beat;
      step++;
    }
  }

  function setStyle(name) {
    if (name === styleName) return;
    styleName = name;
    style = STYLES[name] || STYLES.embers;
    lastNote = 0;
    if (playing) startAmbience();
  }

  function play(name) {
    if (!ensure()) return false;
    if (ctx.state === "suspended") ctx.resume();
    setStyle(name || styleName || "embers");
    if (playing) return true;
    playing = true;
    nextTime = ctx.currentTime + 0.1; step = 0;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(volume, ctx.currentTime, 1.2);
    startAmbience();
    timer = setInterval(schedule, 150);
    return true;
  }

  function stop() {
    if (!playing) return;
    playing = false;
    clearInterval(timer);
    master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.4);
    setTimeout(() => { if (!playing) stopAmbience(); }, 1500);
  }

  function setVolume(v) {
    volume = Math.max(0, Math.min(1, v)) * 0.9;
    if (ctx && playing) master.gain.setTargetAtTime(volume, ctx.currentTime, 0.2);
  }

  return { play, stop, setStyle, setVolume, isPlaying: () => playing, styles: Object.keys(STYLES) };
})();
