/* =========================================================
   Ritual — escenarios (temas)
   Cada escenario define: imagen de fondo, color de acento,
   partículas, fuente de títulos, voz de los efectos de sonido
   y estilo de la música generada.
   Los tres escenarios nuevos (océano, bosque, cosmos) se dibujan
   en SVG desde el código, así que no necesitan archivos.
   ========================================================= */
"use strict";

const THEMES = {
  "": {
    name: "Brasas de Ritual", accent: "#ef554f", accent2: "#ffae6b", rgb: "239,85,79", bar: "#12070a",
    particles: "embers", pcolor: "255,110,70",
    font: { family: "Cinzel", query: "Cinzel:wght@600;700;800" },
    voice: { wave: "triangle", mul: 1, chord: [659.3, 987.8, 1318.5], arp: 0.08 },
    music: "embers",
  },
  "bg-volcano": {
    name: "Reino volcánico", accent: "#ff6a3d", accent2: "#ffc15e", rgb: "255,106,61", bar: "#160805",
    particles: "embers", pcolor: "255,150,60",
    font: { family: "Metamorphous", query: "Metamorphous" },
    voice: { wave: "sawtooth", mul: 0.6, chord: [293.7, 440, 587.3], arp: 0.06, soft: true },
    music: "volcano",
  },
  "bg-sakura": {
    name: "Jardín de cerezos", accent: "#ff6fae", accent2: "#ffc2dc", rgb: "255,111,174", bar: "#140812",
    particles: "petals", pcolor: "255,175,210",
    font: { family: "Shippori Mincho", query: "Shippori+Mincho:wght@600;800" },
    voice: { wave: "triangle", mul: 1.2, chord: [880, 1046.5, 1318.5], arp: 0.11, pluck: true },
    music: "sakura",
  },
  "bg-moon": {
    name: "Castillo lunar", accent: "#a77bff", accent2: "#e0b3ff", rgb: "167,123,255", bar: "#0c0816",
    particles: "fireflies", pcolor: "205,175,255",
    font: { family: "Cinzel Decorative", query: "Cinzel+Decorative:wght@700" },
    voice: { wave: "sine", mul: 1.5, chord: [1318.5, 1568, 1975.5], arp: 0.12, bell: true },
    music: "moon",
  },
  "bg-storm": {
    name: "Ruinas de tormenta", accent: "#5aa2ff", accent2: "#9fd0ff", rgb: "90,162,255", bar: "#070b14",
    particles: "rain", pcolor: "185,215,255",
    font: { family: "MedievalSharp", query: "MedievalSharp" },
    voice: { wave: "square", mul: 0.8, chord: [392, 587.3, 784], arp: 0.07, soft: true },
    music: "storm",
  },
  "bg-clockwork": {
    name: "Ciudad de relojería", accent: "#e3a43c", accent2: "#ffd98a", rgb: "227,164,60", bar: "#120c05",
    particles: "dust", pcolor: "255,215,140",
    font: { family: "Special Elite", query: "Special+Elite" },
    voice: { wave: "square", mul: 1.3, chord: [784, 987.8, 1174.7], arp: 0.05, click: true },
    music: "clockwork",
  },
  "bg-aurora": {
    name: "Glaciar aurora", accent: "#3fd6c0", accent2: "#a6f5ff", rgb: "63,214,192", bar: "#05100f",
    particles: "snow", pcolor: "235,250,255",
    font: { family: "Philosopher", query: "Philosopher:wght@700" },
    voice: { wave: "sine", mul: 1.8, chord: [1396.9, 1760, 2093], arp: 0.1, bell: true },
    music: "aurora",
  },
  "bg-ocean": {
    name: "Abismo marino", accent: "#2bc4e6", accent2: "#8ff0ff", rgb: "43,196,230", bar: "#03101a",
    particles: "bubbles", pcolor: "170,240,255",
    font: { family: "Marcellus", query: "Marcellus" },
    voice: { wave: "sine", mul: 0.9, chord: [523.3, 659.3, 784], arp: 0.09, glide: true },
    music: "ocean", procedural: "ocean",
  },
  "bg-forest": {
    name: "Bosque encantado", accent: "#6fdc7a", accent2: "#d4ff9a", rgb: "111,220,122", bar: "#06110a",
    particles: "fireflies", pcolor: "200,255,150",
    font: { family: "Uncial Antiqua", query: "Uncial+Antiqua" },
    voice: { wave: "sine", mul: 1.1, chord: [587.3, 784, 987.8], arp: 0.09, wood: true },
    music: "forest", procedural: "forest",
  },
  "bg-cosmos": {
    name: "Nebulosa estelar", accent: "#b46cff", accent2: "#6ff3ff", rgb: "180,108,255", bar: "#08051a",
    particles: "stars", pcolor: "255,255,255",
    font: { family: "Orbitron", query: "Orbitron:wght@600;800" },
    voice: { wave: "square", mul: 1.4, chord: [880, 1108.7, 1318.5], arp: 0.045, synth: true },
    music: "cosmos", procedural: "cosmos",
  },
};

const PROFILE_COSMETICS = [
  { id: "bg-volcano", type: "background", name: "Reino volcánico", price: 20, path: "cosmetics/backgrounds/reino-volcanico.jpg" },
  { id: "bg-sakura", type: "background", name: "Jardín de cerezos", price: 20, path: "cosmetics/backgrounds/jardin-cerezo.jpg" },
  { id: "bg-moon", type: "background", name: "Castillo lunar", price: 20, path: "cosmetics/backgrounds/castillo-lunar.jpg" },
  { id: "bg-storm", type: "background", name: "Ruinas de tormenta", price: 20, path: "cosmetics/backgrounds/ruinas-tormenta.jpg" },
  { id: "bg-clockwork", type: "background", name: "Ciudad de relojería", price: 20, path: "cosmetics/backgrounds/ciudad-relojeria.jpg" },
  { id: "bg-aurora", type: "background", name: "Glaciar aurora", price: 20, path: "cosmetics/backgrounds/glaciar-aurora.jpg" },
  { id: "bg-ocean", type: "background", name: "Abismo marino", price: 25, scene: "ocean" },
  { id: "bg-forest", type: "background", name: "Bosque encantado", price: 25, scene: "forest" },
  { id: "bg-cosmos", type: "background", name: "Nebulosa estelar", price: 25, scene: "cosmos" },
  { id: "bn-volcano", type: "banner", name: "Volcán crepuscular", price: 15, path: "cosmetics/banners/lava-volcan.png" },
  { id: "bn-sakura", type: "banner", name: "Castillo de cerezos", price: 15, path: "cosmetics/banners/castillo-cerezos.png" },
  { id: "bn-moon", type: "banner", name: "Castillo lunar", price: 15, path: "cosmetics/banners/castillo-lunar.png" },
  { id: "bn-storm", type: "banner", name: "Costa tormentosa", price: 15, path: "cosmetics/banners/costa-tormenta.png" },
  { id: "bn-clockwork", type: "banner", name: "Ciudad steampunk", price: 15, path: "cosmetics/banners/ciudad-steampunk.png" },
  { id: "bn-aurora", type: "banner", name: "Aurora helada", price: 15, path: "cosmetics/banners/aurora-helada.png" },
  { id: "bn-ocean", type: "banner", name: "Arrecife hundido", price: 15, scene: "ocean" },
  { id: "bn-forest", type: "banner", name: "Claro del bosque", price: 15, scene: "forest" },
  { id: "bn-cosmos", type: "banner", name: "Horizonte estelar", price: 15, scene: "cosmos" },
];

/* ---------- Escenarios dibujados en SVG ---------- */
const SceneArt = (() => {
  const cache = {};
  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function ridge(r, w, h, base, amp, steps, jag = 0.5) {
    let d = `M0 ${h} L0 ${base}`;
    for (let i = 1; i <= steps; i++) {
      const x = (w / steps) * i;
      const y = base - amp * (0.35 + r() * 0.65) * (i % 2 ? 1 : jag);
      d += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return d + ` L${w} ${h} Z`;
  }
  function pines(r, w, h, base, size, count, color, op) {
    let s = "";
    for (let i = 0; i < count; i++) {
      const x = r() * w, hh = size * (0.6 + r() * 0.7), ww = hh * 0.36, y = base + r() * size * 0.25;
      s += `<path d="M${x} ${y - hh} L${x + ww} ${y} L${x + ww * 0.25} ${y} L${x + ww * 0.25} ${y + hh * 0.12} L${x - ww * 0.25} ${y + hh * 0.12} L${x - ww * 0.25} ${y} L${x - ww} ${y} Z" fill="${color}" opacity="${op}"/>`;
    }
    return s + `<rect x="0" y="${base + size * 0.1}" width="${w}" height="${h}" fill="${color}" opacity="${op}"/>`;
  }
  function stars(r, w, h, n, maxY) {
    let s = "";
    for (let i = 0; i < n; i++) {
      const rr = r() < 0.92 ? 0.6 + r() * 0.9 : 1.6 + r() * 1.2;
      s += `<circle cx="${(r() * w).toFixed(1)}" cy="${(r() * maxY).toFixed(1)}" r="${rr.toFixed(2)}" fill="#fff" opacity="${(0.35 + r() * 0.65).toFixed(2)}"/>`;
    }
    return s;
  }

  function ocean(w, h) {
    const r = rng(7);
    let rays = "";
    for (let i = 0; i < 7; i++) {
      const x = w * (0.1 + r() * 0.8), sp = w * (0.06 + r() * 0.08);
      rays += `<polygon points="${x - sp * 0.3},0 ${x + sp * 0.3},0 ${x + sp * 2},${h * 0.85} ${x - sp * 0.6},${h * 0.85}" fill="url(#ray)" opacity="${0.18 + r() * 0.2}"/>`;
    }
    let weeds = "";
    for (let i = 0; i < 16; i++) {
      const x = r() * w, hh = h * (0.12 + r() * 0.2), bend = (r() - 0.5) * 50;
      weeds += `<path d="M${x} ${h} C${x + bend} ${h - hh * 0.4} ${x - bend} ${h - hh * 0.7} ${x + bend * 0.6} ${h - hh}" stroke="#0a3b3a" stroke-width="${4 + r() * 7}" fill="none" stroke-linecap="round" opacity="0.9"/>`;
    }
    let fish = "";
    for (let i = 0; i < 9; i++) {
      const x = r() * w, y = h * (0.25 + r() * 0.35), s = 6 + r() * 10;
      fish += `<path d="M${x} ${y} q${s} ${-s * 0.6} ${s * 2} 0 q${-s} ${s * 0.6} ${-s * 2} 0 l${-s * 0.6} ${-s * 0.4} v${s * 0.8} z" fill="#062a3a" opacity="0.55"/>`;
    }
    const ruins = `<g fill="#05202b" opacity="0.85">
      <rect x="${w * 0.58}" y="${h * 0.66}" width="${w * 0.05}" height="${h * 0.24}"/><rect x="${w * 0.74}" y="${h * 0.62}" width="${w * 0.05}" height="${h * 0.3}"/>
      <path d="M${w * 0.56} ${h * 0.66} h${w * 0.25} v${h * 0.03} h-${w * 0.25} z"/>
      <path d="M${w * 0.6} ${h * 0.69} a${w * 0.08} ${w * 0.08} 0 0 1 ${w * 0.15} 0 v${h * 0.03} h-${w * 0.15} z" opacity="0.6"/></g>`;
    return `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1fa4c7"/><stop offset="0.35" stop-color="#0b5876"/><stop offset="0.75" stop-color="#062c45"/><stop offset="1" stop-color="#02121e"/></linearGradient>
      <linearGradient id="ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9fbff"/><stop offset="1" stop-color="#d9fbff" stop-opacity="0"/></linearGradient></defs>
      <rect width="${w}" height="${h}" fill="url(#g)"/>${rays}${fish}
      <path d="${ridge(r, w, h, h * 0.8, h * 0.12, 9, 0.7)}" fill="#073246" opacity="0.8"/>${ruins}
      <path d="${ridge(r, w, h, h * 0.9, h * 0.06, 14, 0.8)}" fill="#031a26"/>${weeds}`;
  }

  function forest(w, h) {
    const r = rng(11);
    let shrooms = "";
    for (let i = 0; i < 10; i++) {
      const x = r() * w, y = h * (0.9 + r() * 0.06), s = 5 + r() * 8;
      shrooms += `<g><ellipse cx="${x}" cy="${y}" rx="${s * 2.5}" ry="${s}" fill="#b8ff6a" opacity="0.18"/><rect x="${x - s * 0.2}" y="${y - s}" width="${s * 0.4}" height="${s}" fill="#e9ffd0" opacity="0.8"/><path d="M${x - s} ${y - s} a${s} ${s * 0.8} 0 0 1 ${s * 2} 0 z" fill="#7dffb0" opacity="0.9"/></g>`;
    }
    let fog = "";
    for (let i = 0; i < 4; i++) fog += `<rect x="0" y="${h * (0.45 + i * 0.12)}" width="${w}" height="${h * 0.06}" fill="#cfffd8" opacity="0.06"/>`;
    return `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b2a24"/><stop offset="0.45" stop-color="#1d5a3b"/><stop offset="0.7" stop-color="#0d2d1e"/><stop offset="1" stop-color="#030e08"/></linearGradient>
      <radialGradient id="moon" cx="0.7" cy="0.18" r="0.35"><stop offset="0" stop-color="#f4ffd9" stop-opacity="0.9"/><stop offset="0.12" stop-color="#e7ffc4" stop-opacity="0.5"/><stop offset="1" stop-color="#e7ffc4" stop-opacity="0"/></radialGradient></defs>
      <rect width="${w}" height="${h}" fill="url(#g)"/><rect width="${w}" height="${h}" fill="url(#moon)"/>
      <circle cx="${w * 0.7}" cy="${h * 0.18}" r="${w * 0.07}" fill="#f6ffe4"/>${stars(r, w, h, 60, h * 0.35)}
      ${pines(r, w, h, h * 0.55, h * 0.22, 22, "#1a4a36", 0.55)}${fog}
      ${pines(r, w, h, h * 0.68, h * 0.28, 16, "#0f3022", 0.8)}
      ${pines(r, w, h, h * 0.82, h * 0.36, 11, "#06150e", 1)}${shrooms}`;
  }

  function cosmos(w, h) {
    const r = rng(23);
    let neb = "";
    const cols = ["#b46cff", "#ff5fb8", "#4fe3ff", "#6c7bff"];
    for (let i = 0; i < 9; i++) {
      neb += `<ellipse cx="${r() * w}" cy="${h * (0.1 + r() * 0.5)}" rx="${w * (0.2 + r() * 0.35)}" ry="${h * (0.06 + r() * 0.12)}" fill="${cols[i % 4]}" opacity="${0.18 + r() * 0.2}" transform="rotate(${(r() - 0.5) * 50} ${w / 2} ${h / 3})"/>`;
    }
    const px = w * 0.28, py = h * 0.3, pr = w * 0.13;
    const planet = `<g><circle cx="${px}" cy="${py}" r="${pr}" fill="url(#pl)"/><ellipse cx="${px}" cy="${py}" rx="${pr * 1.9}" ry="${pr * 0.42}" fill="none" stroke="#ffd8a8" stroke-width="${pr * 0.09}" opacity="0.7" transform="rotate(-18 ${px} ${py})"/></g>`;
    const obs = `<g fill="#05030e"><rect x="${w * 0.72}" y="${h * 0.8}" width="${w * 0.07}" height="${h * 0.06}"/><path d="M${w * 0.715} ${h * 0.8} a${w * 0.04} ${w * 0.04} 0 0 1 ${w * 0.08} 0 z"/><rect x="${w * 0.75}" y="${h * 0.765}" width="${w * 0.045}" height="${w * 0.012}" transform="rotate(-30 ${w * 0.75} ${h * 0.77})"/></g>`;
    return `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0626"/><stop offset="0.6" stop-color="#1a0f45"/><stop offset="1" stop-color="#05030e"/></linearGradient>
      <radialGradient id="pl" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#ffc58f"/><stop offset="0.55" stop-color="#c0558f"/><stop offset="1" stop-color="#2b0f3f"/></radialGradient>
      <filter id="blur"><feGaussianBlur stdDeviation="${w * 0.04}"/></filter></defs>
      <rect width="${w}" height="${h}" fill="url(#g)"/><g filter="url(#blur)">${neb}</g>${stars(r, w, h, 260, h * 0.85)}${planet}
      <path d="${ridge(r, w, h, h * 0.86, h * 0.1, 11, 0.6)}" fill="#0b0720"/>${obs}
      <path d="${ridge(r, w, h, h * 0.93, h * 0.05, 18, 0.8)}" fill="#030208"/>`;
  }

  const ART = { ocean, forest, cosmos };
  function url(scene, kind = "background") {
    const key = scene + kind;
    if (cache[key]) return cache[key];
    const [w, h] = kind === "banner" ? [1500, 300] : [720, 1440];
    let body = ART[scene](w, kind === "banner" ? h * 4.8 : h);
    const vb = kind === "banner" ? `0 ${h * 2.6} ${w} ${h}` : `0 0 ${w} ${h}`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" preserveAspectRatio="xMidYMid slice">${body}</svg>`;
    return (cache[key] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg));
  }
  return { url };
})();

function cosmeticUrl(c) {
  if (!c) return "";
  return c.scene ? SceneArt.url(c.scene, c.type) : c.path;
}

/* ---------- Fuente, icono y color de barra según el tema ---------- */
const ThemeExtras = (() => {
  const loaded = new Set();
  function loadFont(font) {
    if (!font || loaded.has(font.family)) return;
    loaded.add(font.family);
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = `https://fonts.googleapis.com/css2?family=${font.query}&display=swap`;
    document.head.appendChild(l);
  }
  function favicon(color) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="#120709"/><g fill="none" stroke="${color}" stroke-width="5" stroke-linejoin="round"><circle cx="50" cy="50" r="38"/><path d="M36 74V26h21c12 0 19 6 19 16 0 7-4 12-11 15l15 17H64L50 59h-1v15zm13-27h8c5 0 8-2 8-5s-3-5-8-5h-8z"/></g></svg>`;
    let link = document.querySelector("link[rel='icon']");
    if (!link) { link = document.createElement("link"); link.rel = "icon"; document.head.appendChild(link); }
    link.type = "image/svg+xml";
    link.removeAttribute("sizes");
    link.href = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  function apply(th) {
    loadFont(th.font);
    document.body.style.setProperty("--display", `"${th.font.family}", "Cinzel", Georgia, serif`);
    favicon(th.accent);
    const meta = document.querySelector("meta[name='theme-color']");
    if (meta) meta.content = th.bar;
  }
  return { apply, loadFont };
})();
