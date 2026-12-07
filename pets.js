/* =========================================================
   Ritual — mascotas
   Una mascota por rareza. Cada hoja de sprites (pet/<id>.webp)
   tiene 8 filas (etapas) × 8 cuadros (avance dentro de la etapa).
   Filas 1–4: el huevo, según el % de incubación.
   Filas 5–8: bebé, joven, adulto y ancestral, según los días de crecimiento.
   ========================================================= */
"use strict";

const SPECIES = {
  brotin: { name: "Brotín", rarity: "comun", sheet: "pet/brotin.webp", aura: "130,230,120", icon: "🌱",
    power: { cats: ["Bienestar"], pct: 10 }, powerText: "+10% XP en hábitos de Bienestar" },
  buho: { name: "Búho arcano", rarity: "raro", sheet: "pet/buho.webp", aura: "110,170,255", icon: "🦉",
    power: { cats: ["Enfoque"], pct: 10 }, powerText: "+10% XP en hábitos de Enfoque" },
  grifo: { name: "Grifo", rarity: "epico", sheet: "pet/grifo.webp", aura: "200,150,255", icon: "🦅",
    power: { cats: ["Movimiento", "Salud"], pct: 10 }, powerText: "+10% XP en Movimiento y Salud" },
  fenix: { name: "Fénix", rarity: "legendario", sheet: "pet/fenix.webp", aura: "255,160,70", icon: "🔥",
    power: { shield: true }, powerText: "Protege tu racha 1 vez al mes" },
  kitsune: { name: "Kitsune", rarity: "mitico", sheet: "pet/kitsune.webp", aura: "160,215,255", icon: "🦊",
    power: { all: true, pct: 10, coin: 1 }, powerText: "+10% XP en todo y +1 moneda por meta cumplida" },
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
