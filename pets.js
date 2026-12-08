/* =========================================================
   Ritual — mascotas
   Catálogo de especies (varias por rareza). evolve.js dibuja las
   hojas pixel art (px) y maneja etapas, evolución y cofres.
   Las funciones de abajo son el respaldo de las hojas antiguas.
   ========================================================= */
"use strict";

/* px: hoja pixel art de 512×960 (8 bucles de etapa + 7 transiciones, cuadros de 64×64) que usa evolve.js.
   Los poderes son provisionales hasta definir los 37. */
const SPECIES = {
  // Comunes
  brotin: { name: "Brotín", rarity: "comun", px: "pet/brotin.webp", aura: "130,230,120", icon: "🌱",
    power: { cats: ["Bienestar"], pct: 10 }, powerText: "+10% XP en hábitos de Bienestar" },
  gotin: { name: "Gotín", rarity: "comun", px: "pet/gotin.webp", aura: "110,190,255", icon: "💧",
    power: { cats: ["Salud"], pct: 10 }, powerText: "+10% XP en hábitos de Salud" },
  piedron: { name: "Piedrón", rarity: "comun", px: "pet/piedron.webp", aura: "170,200,140", icon: "🪨",
    power: { cats: ["Personal"], pct: 10 }, powerText: "+10% XP en hábitos Personales" },
  pollito: { name: "Pollito", rarity: "comun", px: "pet/pollito.webp", aura: "255,220,110", icon: "🐤",
    power: { cats: ["Movimiento"], pct: 10 }, powerText: "+10% XP en hábitos de Movimiento" },
  hongui: { name: "Hongui", rarity: "comun", px: "pet/hongui.webp", aura: "240,120,100", icon: "🍄",
    power: { cats: ["Bienestar"], pct: 10 }, powerText: "+10% XP en hábitos de Bienestar" },
  ratoncito: { name: "Ratoncito", rarity: "comun", px: "pet/ratoncito.webp", aura: "200,200,220", icon: "🐭",
    power: { cats: ["Enfoque"], pct: 10 }, powerText: "+10% XP en hábitos de Enfoque" },
  caracolin: { name: "Caracolín", rarity: "comun", px: "pet/caracolin.webp", aura: "210,170,120", icon: "🐌",
    power: { cats: ["Bienestar"], pct: 10 }, powerText: "+10% XP en hábitos de Bienestar" },
  pancito: { name: "Pancito", rarity: "comun", px: "pet/pancito.webp", aura: "240,200,150", icon: "🐰",
    power: { cats: ["Personal"], pct: 10 }, powerText: "+10% XP en hábitos Personales" },
  erizo: { name: "Erizo", rarity: "comun", px: "pet/erizo.webp", aura: "200,150,110", icon: "🦔",
    power: { cats: ["Salud"], pct: 10 }, powerText: "+10% XP en hábitos de Salud" },
  ranita: { name: "Ranita", rarity: "comun", px: "pet/ranita.webp", aura: "130,220,120", icon: "🐸",
    power: { cats: ["Movimiento"], pct: 10 }, powerText: "+10% XP en hábitos de Movimiento" },
  abejita: { name: "Abejita", rarity: "comun", px: "pet/abejita.webp", aura: "255,200,80", icon: "🐝",
    power: { cats: ["Enfoque"], pct: 10 }, powerText: "+10% XP en hábitos de Enfoque" },
  patito: { name: "Patito", rarity: "comun", px: "pet/patito.webp", aura: "255,230,120", icon: "🦆",
    power: { cats: ["Personal"], pct: 10 }, powerText: "+10% XP en hábitos Personales" },
  // Raros
  buho: { name: "Búho arcano", rarity: "raro", px: "pet/buho.webp", aura: "110,170,255", icon: "🦉",
    power: { cats: ["Enfoque"], pct: 15 }, powerText: "+15% XP en hábitos de Enfoque" },
  zorro_otono: { name: "Zorro de Otoño", rarity: "raro", px: "pet/zorro_otono.webp", aura: "255,150,70", icon: "🍂",
    power: { cats: ["Personal"], pct: 15 }, powerText: "+15% XP en hábitos Personales" },
  pinguino_aurora: { name: "Pingüino Aurora", rarity: "raro", px: "pet/pinguino_aurora.webp", aura: "140,240,210", icon: "🐧",
    power: { cats: ["Salud"], pct: 15 }, powerText: "+15% XP en hábitos de Salud" },
  ciervo_cristal: { name: "Ciervo de Cristal", rarity: "raro", px: "pet/ciervo_cristal.webp", aura: "150,240,220", icon: "🦌",
    power: { cats: ["Bienestar"], pct: 15 }, powerText: "+15% XP en hábitos de Bienestar" },
  gato_tormenta: { name: "Gato Tormenta", rarity: "raro", px: "pet/gato_tormenta.webp", aura: "250,230,110", icon: "🐈‍⬛",
    power: { cats: ["Movimiento"], pct: 15 }, powerText: "+15% XP en hábitos de Movimiento" },
  tortuga_runica: { name: "Tortuga Musgo Rúnico", rarity: "raro", px: "pet/tortuga_runica.webp", aura: "120,230,150", icon: "🐢",
    power: { cats: ["Salud"], pct: 15 }, powerText: "+15% XP en hábitos de Salud" },
  lobo_lunar: { name: "Lobo Lunar", rarity: "raro", px: "pet/lobo_lunar.webp", aura: "170,200,255", icon: "🐺",
    power: { cats: ["Movimiento"], pct: 15 }, powerText: "+15% XP en hábitos de Movimiento" },
  mapache_relojero: { name: "Mapache Relojero", rarity: "raro", px: "pet/mapache_relojero.webp", aura: "255,200,90", icon: "🦝",
    power: { cats: ["Enfoque"], pct: 15 }, powerText: "+15% XP en hábitos de Enfoque" },
  ranita_lunar: { name: "Ranita Lunar", rarity: "raro", px: "pet/ranita_lunar.webp", aura: "120,140,255", icon: "🌙",
    power: { cats: ["Bienestar"], pct: 15 }, powerText: "+15% XP en hábitos de Bienestar" },
  // Épicos, legendarios y míticos
  grifo: { name: "Grifo", rarity: "epico", px: "pet/grifo.webp", aura: "200,150,255", icon: "🦅",
    power: { cats: ["Movimiento", "Salud"], pct: 10 }, powerText: "+10% XP en Movimiento y Salud" },
  fenix: { name: "Fénix", rarity: "legendario", px: "pet/fenix.webp", aura: "255,160,70", icon: "🔥",
    power: { shield: true }, powerText: "Protege tu racha 1 vez al mes" },
  kitsune: { name: "Kitsune", rarity: "mitico", px: "pet/kitsune.webp", aura: "160,215,255", icon: "🦊",
    power: { all: true, pct: 10, coin: 1 }, powerText: "+10% XP en todo y +1 moneda por meta cumplida" },
  // Exclusiva del creador de Ritual: no sale en cofres ni cuenta para el álbum.
  kitsune_celestial: { name: "Kitsune Celestial", rarity: "mitico", exclusive: true, px: "pet/kitsune.webp", aura: "255,210,110", icon: "✨",
    power: { all: true, pct: 15, coin: 2 }, powerText: "+15% XP en todo y +2 monedas por meta cumplida" },
};
const SPECIES_BY_RARITY = { comun: "brotin", raro: "buho", epico: "grifo", legendario: "fenix", mitico: "kitsune" };
const EGG_STAGE_NAMES = ["Huevo", "Primeras grietas", "Agrietado", "A punto de eclosionar"];
const PET_STAGE_NAMES = ["Bebé", "Joven", "Adulto", "Ancestral"];
/* Días de crecimiento (días con meta cumplida tras nacer) en que empieza cada etapa; 100 = forma final. */
const GROWTH = [0, 8, 20, 60, 100];
const PET_MAX = GROWTH[GROWTH.length - 1];

const speciesId = (x) => (SPECIES[x?.species] ? x.species : SPECIES_BY_RARITY[x?.rarity] || "brotin");
const speciesOf = (x) => SPECIES[speciesId(x)];

/* Huevo: 32 cuadros repartidos según el % de incubación. */
function eggFrame(e) {
  const f = Math.max(0, Math.min(0.9999, (e.progress || 0) / eggGoal(e)));
  const idx = Math.floor(f * 32);
  const row = Math.floor(idx / 8);
  return { row, col: idx % 8, stageName: EGG_STAGE_NAMES[row], p: (idx % 8) / 7 };
}

/* Mascota nacida: etapa según los días de crecimiento y cuadro según el avance dentro de ella. */
function petFrame(p) {
  const g = Math.max(0, Math.min(PET_MAX, p.growth || 0));
  let st = 0;
  for (let i = 0; i < 4; i++) if (g >= GROWTH[i]) st = i;
  const lo = GROWTH[st], hi = GROWTH[st + 1];
  const col = g >= PET_MAX ? 7 : Math.min(7, Math.floor(((g - lo) / (hi - lo)) * 8));
  return { row: 4 + st, col, stage: st, stageName: PET_STAGE_NAMES[st], p: col / 7, next: g >= PET_MAX ? null : hi, lo, hi };
}

/* HTML del sprite: un recorte de la hoja con un aura y un leve crecimiento según el avance. */
function spriteHtml(x, size, isEgg) {
  const sp = speciesOf(x);
  const fr = isEgg ? eggFrame(x) : petFrame(x);
  return `<span class="sprite" aria-hidden="true" style="--sheet:url('${sp.sheet}');--c:${fr.col};--r:${fr.row};--sz:${size}px;--aura:${sp.aura};--p:${fr.p.toFixed(2)}"><i></i></span>`;
}

/* Compañera: la mascota que da su poder. */
function companion() {
  const ps = state.petSystem;
  return ps.pets.find((p) => p.id === ps.companionId) || null;
}
function companionPower() { const c = companion(); return c ? speciesOf(c).power : null; }

/* XP con el poder de la compañera aplicado (category = null para misiones generales). */
function withPetBonus(xp, category) {
  const pw = companionPower();
  if (!pw || !pw.pct) return xp;
  if (pw.all || (category && pw.cats && pw.cats.includes(category))) return Math.round(xp * (1 + pw.pct / 100));
  return xp;
}
