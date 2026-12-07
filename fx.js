/* =========================================================
   Ritual — efectos visuales, sonido y vibración
   Expone window.FX. No depende del estado de la app: app.js
   le pasa las preferencias con FX.configure().
   ========================================================= */
(function () {
  "use strict";

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const opts = { sfx: true, haptics: true, reduceMotion: false, particles: true };
  const still = () => opts.reduceMotion || prefersReduced.matches;

  /* ---------------- Partículas del escenario ---------------- */
  const ambient = { canvas: null, ctx: null, w: 0, h: 0, dpr: 1, parts: [], kind: "embers", color: "255,120,80", raf: 0, last: 0, flashAt: 0 };

  const KINDS = {
    embers: { count: 34, make: (w, h) => ({ x: Math.random() * w, y: h + Math.random() * h * 0.5, r: 0.8 + Math.random() * 2.2, vx: (Math.random() - 0.5) * 12, vy: -(14 + Math.random() * 30), life: 1, wob: Math.random() * 6.28 }) },
    petals: { count: 22, make: (w, h) => ({ x: Math.random() * w, y: -20 - Math.random() * h * 0.5, r: 3 + Math.random() * 4, vx: 10 + Math.random() * 20, vy: 18 + Math.random() * 22, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 2, wob: Math.random() * 6.28 }) },
    fireflies: { count: 26, make: (w, h) => ({ x: Math.random() * w, y: Math.random() * h, r: 1 + Math.random() * 1.8, vx: (Math.random() - 0.5) * 10, vy: (Math.random() - 0.5) * 10, wob: Math.random() * 6.28, tw: Math.random() * 6.28 }) },
    rain: { count: 70, make: (w, h) => ({ x: Math.random() * (w + 200) - 100, y: Math.random() * -h, r: 9 + Math.random() * 14, vx: -60, vy: 520 + Math.random() * 260 }) },
    dust: { count: 30, make: (w, h) => ({ x: Math.random() * w, y: Math.random() * h, r: 0.8 + Math.random() * 2, vx: 6 + Math.random() * 10, vy: -(2 + Math.random() * 8), wob: Math.random() * 6.28, tw: Math.random() * 6.28 }) },
    bubbles: { count: 26, make: (w, h) => ({ x: Math.random() * w, y: h + Math.random() * h * 0.3, r: 1.5 + Math.random() * 5, vx: 0, vy: -(18 + Math.random() * 40), wob: Math.random() * 6.28 }) },
    stars: { count: 70, make: (w, h) => ({ x: Math.random() * w, y: Math.random() * h * 0.8, r: 0.5 + Math.random() * 1.4, tw: Math.random() * 6.28, sp: 0.6 + Math.random() * 2 }) },
    snow: { count: 48, make: (w, h) => ({ x: Math.random() * w, y: -10 - Math.random() * h, r: 1 + Math.random() * 2.6, vx: (Math.random() - 0.5) * 10, vy: 16 + Math.random() * 26, wob: Math.random() * 6.28 }) },
  };

  function sizeCanvas(c) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth, h = window.innerHeight;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    return { w, h, dpr };
  }

  function seedAmbient() {
    const k = KINDS[ambient.kind] || KINDS.embers;
    const n = window.innerWidth < 500 ? Math.round(k.count * 0.8) : k.count;
    ambient.parts = Array.from({ length: n }, () => {
      const p = k.make(ambient.w, ambient.h);
      // repartir desde el inicio para que no "lleguen" todas juntas
      if (ambient.kind === "embers") p.y = Math.random() * ambient.h;
      if (ambient.kind === "petals" || ambient.kind === "snow" || ambient.kind === "rain" || ambient.kind === "bubbles") p.y = Math.random() * ambient.h;
      return p;
    });
  }

  function stepAmbient(t) {
    ambient.raf = requestAnimationFrame(stepAmbient);
    const dt = Math.min(0.05, (t - (ambient.last || t)) / 1000);
    ambient.last = t;
    const { ctx, w, h, dpr, color } = ambient;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const k = KINDS[ambient.kind] || KINDS.embers;
    for (const p of ambient.parts) {
      switch (ambient.kind) {
        case "embers": {
          p.wob += dt * 2; p.x += (p.vx + Math.sin(p.wob) * 10) * dt; p.y += p.vy * dt; p.life -= dt * 0.07;
          if (p.y < -10 || p.life <= 0) Object.assign(p, k.make(w, h), { life: 1 });
          const a = Math.max(0, Math.min(1, p.life)) * 0.9;
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
          g.addColorStop(0, `rgba(${color},${a})`); g.addColorStop(1, `rgba(${color},0)`);
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, 6.283); ctx.fill();
          break;
        }
        case "petals": {
          p.wob += dt * 1.6; p.rot += p.vr * dt; p.x += (p.vx + Math.sin(p.wob) * 18) * dt; p.y += p.vy * dt;
          if (p.y > h + 20 || p.x > w + 30) Object.assign(p, k.make(w, h), { x: Math.random() * w - 60 });
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, 0.55 + Math.sin(p.wob * 2) * 0.25);
          ctx.fillStyle = `rgba(${color},0.75)`; ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.62, 0, 0, 6.283); ctx.fill(); ctx.restore();
          break;
        }
        case "fireflies":
        case "dust": {
          p.wob += dt; p.tw += dt * (ambient.kind === "fireflies" ? 2.4 : 1.2);
          p.x += (p.vx + Math.sin(p.wob) * 8) * dt; p.y += (p.vy + Math.cos(p.wob * 0.8) * 8) * dt;
          if (p.x < -10) p.x = w + 10; if (p.x > w + 10) p.x = -10; if (p.y < -10) p.y = h + 10; if (p.y > h + 10) p.y = -10;
          const a = (ambient.kind === "fireflies" ? 0.25 : 0.15) + (Math.sin(p.tw) * 0.5 + 0.5) * 0.6;
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
          g.addColorStop(0, `rgba(${color},${a})`); g.addColorStop(1, `rgba(${color},0)`);
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 5, 0, 6.283); ctx.fill();
          break;
        }
        case "rain": {
          p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.y > h + 20) Object.assign(p, k.make(w, h), { y: -20 });
          ctx.strokeStyle = `rgba(${color},0.32)`; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.vx * 0.03, p.y - p.r); ctx.stroke();
          break;
        }
        case "bubbles": {
          p.wob += dt * 2; p.x += Math.sin(p.wob) * 14 * dt; p.y += p.vy * dt;
          if (p.y < -20) Object.assign(p, k.make(w, h));
          ctx.strokeStyle = `rgba(${color},0.55)`; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.stroke();
          ctx.fillStyle = `rgba(${color},0.35)`; ctx.beginPath(); ctx.arc(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.25, 0, 6.283); ctx.fill();
          break;
        }
        case "stars": {
          p.tw += dt * p.sp;
          const a = 0.25 + (Math.sin(p.tw) * 0.5 + 0.5) * 0.75;
          ctx.fillStyle = `rgba(${color},${a})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
          break;
        }
        case "snow": {
          p.wob += dt * 1.3; p.x += (p.vx + Math.sin(p.wob) * 12) * dt; p.y += p.vy * dt;
          if (p.y > h + 10) Object.assign(p, k.make(w, h), { y: -10 });
          ctx.fillStyle = `rgba(${color},0.8)`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
          break;
        }
      }
    }
    // estrellas fugaces en el escenario cósmico
    if (ambient.kind === "stars") {
      if (!ambient.shoot && Math.random() < dt * 0.12) ambient.shoot = { x: Math.random() * w * 0.8, y: Math.random() * h * 0.4, life: 1 };
      const s = ambient.shoot;
      if (s) {
        s.life -= dt * 1.4; s.x += 520 * dt; s.y += 220 * dt;
        const g = ctx.createLinearGradient(s.x, s.y, s.x - 90, s.y - 38);
        g.addColorStop(0, `rgba(255,255,255,${Math.max(0, s.life)})`); g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - 90, s.y - 38); ctx.stroke();
        if (s.life <= 0) ambient.shoot = null;
      }
    }
    // relámpagos ocasionales en el escenario de tormenta
    if (ambient.kind === "rain" && t > ambient.flashAt) {
      ambient.flashAt = t + 9000 + Math.random() * 14000;
      if (ambient.last > 1500) {
        const img = document.getElementById("sceneImg");
        if (img) { img.classList.remove("lightning"); void img.offsetWidth; img.classList.add("lightning"); }
      }
    }
  }

  function startAmbient() {
    stopAmbient();
    if (!ambient.canvas || still() || !opts.particles || document.hidden) {
      if (ambient.ctx) ambient.ctx.clearRect(0, 0, ambient.canvas.width, ambient.canvas.height);
      return;
    }
    ambient.last = 0;
    ambient.raf = requestAnimationFrame(stepAmbient);
  }
  function stopAmbient() { if (ambient.raf) cancelAnimationFrame(ambient.raf); ambient.raf = 0; }

  function setAmbient(kind, rgb) {
    ambient.kind = KINDS[kind] ? kind : "embers";
    ambient.color = rgb || "255,120,80";
    if (!ambient.canvas) return;
    seedAmbient();
    startAmbient();
  }

  /* ---------------- Ráfagas y confeti ---------------- */
  const fx = { canvas: null, ctx: null, w: 0, h: 0, dpr: 1, parts: [], raf: 0, last: 0 };

  function stepFx(t) {
    const dt = Math.min(0.05, (t - (fx.last || t)) / 1000);
    fx.last = t;
    const { ctx, w, h, dpr } = fx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    fx.parts = fx.parts.filter((p) => p.life > 0);
    for (const p of fx.parts) {
      p.life -= dt / p.ttl;
      p.vy += p.g * dt; p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      const a = Math.max(0, Math.min(1, p.life * 1.6));
      ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (p.shape === "rect") { ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9); }
      else if (p.shape === "star") { ctx.fillStyle = p.c; star(ctx, p.r); }
      else { ctx.fillStyle = p.c; ctx.shadowColor = p.c; ctx.shadowBlur = 8; ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 6.283); ctx.fill(); }
      ctx.restore();
    }
    if (fx.parts.length) fx.raf = requestAnimationFrame(stepFx);
    else { fx.raf = 0; ctx.clearRect(0, 0, w, h); }
  }
  function star(ctx, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r; const a = (i * Math.PI) / 5; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
  }
  function kick() { if (!fx.raf) { fx.last = 0; fx.raf = requestAnimationFrame(stepFx); } }

  function accentColors() {
    const cs = getComputedStyle(document.documentElement);
    const body = getComputedStyle(document.body);
    const a = (body.getPropertyValue("--accent") || cs.getPropertyValue("--accent")).trim() || "#ef554f";
    const b = (body.getPropertyValue("--accent-2") || cs.getPropertyValue("--accent-2")).trim() || "#ffae6b";
    return [a, b, "#f3c77f", "#ffffff"];
  }

  function burst(x, y, n = 22) {
    if (still() || !fx.ctx) return;
    const cols = accentColors();
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2, sp = 120 + Math.random() * 260;
      fx.parts.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 60, g: 380, drag: 2.2, r: 2 + Math.random() * 3.5, c: cols[i % cols.length], shape: i % 3 ? "dot" : "star", rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10, life: 1, ttl: 0.7 + Math.random() * 0.5 });
    }
    kick();
  }

  function confetti(n = 140) {
    if (still() || !fx.ctx) return;
    const cols = accentColors().concat(["#7ad69a", "#8fb8ff", "#ff8fc0"]);
    for (let i = 0; i < n; i++) {
      const left = i % 2 === 0;
      fx.parts.push({ x: left ? -10 : fx.w + 10, y: fx.h * (0.55 + Math.random() * 0.3), vx: (left ? 1 : -1) * (260 + Math.random() * 420), vy: -(420 + Math.random() * 520), g: 620, drag: 0.9, r: 3 + Math.random() * 4, c: cols[i % cols.length], shape: i % 4 ? "rect" : "star", rot: Math.random() * 6, vr: (Math.random() - 0.5) * 16, life: 1, ttl: 2 + Math.random() * 1.4 });
    }
    kick();
  }

  function floatText(x, y, text) {
    if (still()) return;
    const el = document.createElement("div");
    el.className = "float-xp"; el.textContent = text;
    el.style.left = x + "px"; el.style.top = y - 10 + "px";
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1200);
  }

  function ripple(e, el) {
    if (still()) return;
    const r = el.getBoundingClientRect(), d = Math.max(r.width, r.height);
    const s = document.createElement("span");
    s.className = "ripple";
    s.style.width = s.style.height = d + "px";
    s.style.left = (e.clientX || r.left + r.width / 2) - r.left - d / 2 + "px";
    s.style.top = (e.clientY || r.top + r.height / 2) - r.top - d / 2 + "px";
    el.appendChild(s);
    setTimeout(() => s.remove(), 620);
  }

  /* ---------------- Sonido (sintetizado, sin archivos) ---------------- */
  let audioCtx = null;
  function ac() {
    if (!audioCtx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      audioCtx = new C();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }
  function tone(freq, start, dur, type = "sine", vol = 0.12) {
    const c = ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, c.currentTime + start);
    g.gain.setValueAtTime(0.0001, c.currentTime + start);
    g.gain.exponentialRampToValueAtTime(vol, c.currentTime + start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
    o.connect(g).connect(c.destination);
    o.start(c.currentTime + start); o.stop(c.currentTime + start + dur + 0.05);
  }
  // La "voz" cambia con el escenario: forma de onda, altura y acorde de victoria.
  let V = { wave: "triangle", mul: 1, chord: [659.3, 987.8, 1318.5], arp: 0.08 };
  function setVoice(v) { V = Object.assign({ wave: "triangle", mul: 1, chord: [659.3, 987.8, 1318.5], arp: 0.08 }, v || {}); }
  const vol = (x) => (V.soft || V.wave === "square" || V.wave === "sawtooth" ? x * 0.45 : x);
  function click(start = 0) {
    const c = ac(); if (!c) return;
    const b = c.createBuffer(1, c.sampleRate * 0.03, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = c.createBufferSource(), g = c.createGain(); g.gain.value = 0.12; s.buffer = b;
    s.connect(g).connect(c.destination); s.start(c.currentTime + start);
  }
  function note(f, start, dur, vv) {
    if (V.glide) { const c = ac(); if (!c) return; const o = c.createOscillator(), g = c.createGain(); o.type = "sine"; o.frequency.setValueAtTime(f * 0.8, c.currentTime + start); o.frequency.exponentialRampToValueAtTime(f, c.currentTime + start + 0.12); g.gain.setValueAtTime(0.0001, c.currentTime + start); g.gain.exponentialRampToValueAtTime(vv, c.currentTime + start + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur); o.connect(g).connect(c.destination); o.start(c.currentTime + start); o.stop(c.currentTime + start + dur + 0.05); return; }
    tone(f, start, V.pluck || V.wood ? Math.min(dur, 0.35) : dur, V.wave, vol(vv));
    if (V.bell) tone(f * 2.76, start, dur * 0.6, "sine", vv * 0.25);
  }
  const SOUNDS = {
    tick: () => { if (V.click) click(); note(740 * V.mul, 0, 0.09, 0.07); },
    undo: () => note(330 * V.mul, 0, 0.12, 0.07),
    complete: () => { if (V.click) { click(); click(0.06); } V.chord.forEach((f, i) => note(f, i * V.arp, 0.4 + i * 0.1, 0.1 - i * 0.015)); },
    coin: () => { tone(1567.98, 0, 0.08, "square", 0.035); tone(2093, 0.07, 0.22, "square", 0.035); },
    levelup: () => [1, 1.26, 1.5, 2, 2.52].forEach((r, i) => note(523.25 * V.mul * r, i * 0.09, 0.45, 0.09)),
    allDone: () => [0.75, 1, 1.26, 1.5, 2].forEach((r, i) => note(523.25 * V.mul * r, i * 0.07, 0.6, 0.08)),
    error: () => { tone(180, 0, 0.18, "sawtooth", 0.04); tone(140, 0.08, 0.2, "sawtooth", 0.04); },
    pop: () => note(520 * V.mul, 0, 0.07, 0.08),
    chest: () => { click(); [0.5, 0.63, 0.75, 1, 1.26, 1.5, 2].forEach((r, i) => note(784 * r, 0.05 + i * 0.05, 0.5, 0.06)); },
  };
  const activated = () => !navigator.userActivation || navigator.userActivation.hasBeenActive;
  function sfx(name) { if (!opts.sfx || !activated()) return; try { SOUNDS[name] && SOUNDS[name](); } catch (_) { /* audio no disponible */ } }

  const PATTERNS = { chest: [20, 40, 20, 40, 80], tick: 8, complete: [14, 40, 22], coin: [6, 30, 6], levelup: [20, 60, 20, 60, 40], error: [40, 40, 40], pop: 6, undo: 10, allDone: [30, 50, 30, 50, 60] };
  function haptic(name) { if (!opts.haptics || !navigator.vibrate || !activated()) return; try { navigator.vibrate(PATTERNS[name] || 10); } catch (_) {} }

  function feedback(name) { sfx(name); haptic(name); }

  /* ---------------- Contador animado ---------------- */
  function countTo(el, to, suffix = "") {
    if (!el) return;
    const from = Number(el.dataset.val ?? to);
    el.dataset.val = to;
    if (still() || from === to) { el.textContent = to + suffix; return; }
    const t0 = performance.now(), dur = 600;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(from + (to - from) * e) + suffix;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------------- Inicio ---------------- */
  function init() {
    ambient.canvas = document.getElementById("ambientCanvas");
    fx.canvas = document.getElementById("fxCanvas");
    if (!ambient.canvas || !fx.canvas) return;
    ambient.ctx = ambient.canvas.getContext("2d");
    fx.ctx = fx.canvas.getContext("2d");
    const resize = () => {
      Object.assign(ambient, sizeCanvas(ambient.canvas));
      Object.assign(fx, sizeCanvas(fx.canvas));
      seedAmbient();
    };
    resize();
    let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(resize, 150); });
    document.addEventListener("visibilitychange", () => (document.hidden ? stopAmbient() : startAmbient()));
    startAmbient();
  }

  function configure(o) {
    Object.assign(opts, o);
    document.body.classList.toggle("reduce-motion", !!opts.reduceMotion);
    startAmbient();
  }

  window.FX = { init, configure, setAmbient, setVoice, burst, confetti, floatText, ripple, sfx, haptic, feedback, countTo, still };
})();
