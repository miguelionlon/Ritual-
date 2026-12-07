/* =========================================================
   Ritual — lógica de la aplicación
   Mantiene el mismo formato de datos que la versión anterior
   (localStorage "ritual-routine-v1" y tablas de Supabase), así
   que el progreso existente se conserva.
   ========================================================= */
"use strict";

/* ---------------------------------------------------------
   1. Constantes del juego
   --------------------------------------------------------- */
const KEY = "ritual-routine-v1";
const XP_PER_LEVEL = 100;
const MAX_LEVEL = 200;

const DEFAULT_HABITS = [
  { id: "water", name: "Beber un vaso de agua", category: "Salud", xp: 10 },
  { id: "stretch", name: "Estirar o moverse 10 minutos", category: "Movimiento", xp: 20 },
  { id: "read", name: "Leer 10 minutos", category: "Enfoque", xp: 20 },
  { id: "mind", name: "Tomarme 5 minutos para respirar", category: "Bienestar", xp: 10 },
];

const CATEGORY_COLORS = {
  Salud: "#5fc8ff",
  Movimiento: "#7ad69a",
  Enfoque: "#f3c77f",
  Bienestar: "#c79bff",
  Personal: "#ff8f8f",
};

const RETIRED_TITLES = [
  "Primer Juramento", "Paso Firme", "Manos a la Obra", "Voluntad Despierta", "Guardián del Ritmo",
  "Cartógrafo de Aventuras", "Forjador de Constancia", "Custodio de Hábitos", "Vigía Imperturbable",
];

const RANGE_TITLES = [
  { rank: "F", name: "Aspirante", xp: 0, level: 1, price: 0, description: "Todo viaje comienza con un primer paso. Hoy eliges construir el tuyo." },
  { rank: "E", name: "Iniciado", xp: 500, level: 6, price: 20, description: "Has convertido la intención en acción y empiezas a forjar tu camino." },
  { rank: "D", name: "Aventurero", xp: 1400, level: 15, price: 25, description: "Cada jornada te lleva más lejos; ya eres protagonista de tu aventura." },
  { rank: "C", name: "Guardián", xp: 3100, level: 32, price: 35, description: "Proteges los hábitos que has construido y perseveras cuando se complica." },
  { rank: "B", name: "Campeón", xp: 5800, level: 59, price: 45, description: "Tu constancia transforma pequeños pasos en logros extraordinarios." },
  { rank: "A", name: "Héroe", xp: 9000, level: 91, price: 60, description: "Has demostrado que puedes sostener tu propósito a través del tiempo." },
  { rank: "S", name: "Mítico", xp: 12600, level: 127, price: 75, description: "Tu disciplina destaca: tu historia inspira a quienes siguen el camino." },
  { rank: "SS", name: "Leyenda", xp: 16200, level: 163, price: 90, description: "Pocos llegan tan lejos; tu compromiso ya forma parte de una leyenda." },
  {
    rank: "SSS", name: "Trascendente", xp: 19900, level: 200, price: 120,
    description: "Has llevado tu aventura hasta la cima; una constancia fuera de lo común.",
    extra: "También requiere 50 días de meta diaria, 20 misiones generales y 10 misiones semanales o mensuales.",
    check: (s) => s.daysAtGoal >= 50 && s.completedMissions >= 20 && (s.periodicCompleted || 0) >= 10,
  },
];

const SPECIAL_TITLES = [
  { name: "Leyenda del Compromiso", price: 100, req: "Completar 15 misiones generales", check: (s) => s.completedMissions >= 15 },
  { name: "Maestro del Camino", price: 115, req: "Alcanzar una racha de 30 días", check: (s) => (s.bestStreak || s.streak) >= 30 },
  { name: "Eterno Aventurero", price: 130, req: "Completar 250 hábitos", check: (s) => s.totalDone >= 250 },
];

const AVATAR_FRAMES = [
  { name: "Brote de Aventurero", rank: "F", price: 12, req: "Cumplir la meta diaria 5 días", hint: "Un poco de constancia diaria te acercará a este marco.", check: (s) => (s.daysAtGoal || 0) >= 5, style: "frame-brote" },
  { name: "Rosa del Juramento", rank: "E", price: 18, req: "Completar 3 misiones generales", hint: "Tu diario de aventuras puede revelar la pista.", check: (s) => (s.completedMissions || 0) >= 3, style: "frame-rosa" },
  { name: "Laurel del Guardián", rank: "D", price: 25, req: "Alcanzar una racha de 7 días", hint: "La constancia en días consecutivos será la clave.", check: (s) => (s.bestStreak || s.streak || 0) >= 7, style: "frame-laurel" },
  { name: "Cobre Estelar", rank: "C", price: 35, req: "Completar 10 misiones generales o desafíos", hint: "Explora y completa distintas misiones para acercarte.", check: (s) => (s.completedMissions || 0) >= 10, style: "frame-cobre" },
  { name: "Ónix Trascendente", rank: "SS", price: 55, req: "Alcanzar racha de 30 días y cumplir la meta 30 días", hint: "Solo una larga constancia revelará este marco.", check: (s) => (s.bestStreak || s.streak || 0) >= 30 && (s.daysAtGoal || 0) >= 30, style: "frame-onix" },
];

const ACHIEVEMENTS = [
  { icon: "🌅", name: "Primer paso", req: "Completa tu primer hábito", check: (s) => s.totalDone >= 1 },
  { icon: "🔥", name: "En racha", req: "Racha de 3 días", check: (s) => (s.bestStreak || s.streak) >= 3 },
  { icon: "💯", name: "Centenario", req: "Consigue 100 XP", check: (s) => s.totalXp >= 100 },
  { icon: "✨", name: "Rutina maestra", req: "Completa todos tus hábitos diarios en un día", check: (s) => !!s.perfectDays },
  { icon: "🗓️", name: "Semana firme", req: "Racha de 7 días", check: (s) => (s.bestStreak || s.streak) >= 7 },
  { icon: "🗺️", name: "Explorador", req: "Completa 5 misiones generales", check: (s) => s.completedMissions >= 5 },
  { icon: "🐣", name: "Primera eclosión", req: "Haz eclosionar tu primera mascota", check: (s) => s.petSystem.pets.length >= 1 },
  { icon: "👑", name: "Mil XP", req: "Consigue 1000 XP", check: (s) => s.totalXp >= 1000 },
];

/* Rarezas de huevo: días de incubación, color y cómo se ve. */
const RARITY = {
  comun: { name: "Común", days: 20, color: "#a7d98a", cls: "r-comun" },
  raro: { name: "Raro", days: 30, color: "#6fb8ff", cls: "r-raro" },
  epico: { name: "Épico", days: 40, color: "#c98bff", cls: "r-epico" },
  legendario: { name: "Legendario", days: 60, color: "#ffcf5a", cls: "r-legendario" },
  mitico: { name: "Mítico", days: 90, color: "#ff8ae2", cls: "r-mitico" },
};
const RARITY_ORDER = ["comun", "raro", "epico", "legendario", "mitico"];
const CHEST_ODDS = [["comun", 60], ["raro", 30], ["epico", 9], ["legendario", 1]];
const EGG_SHOP_PRICE = 25;

/* Logros por categoría: bronce, plata y oro. */
const CATEGORIES = ["Salud", "Movimiento", "Enfoque", "Bienestar", "Personal"];
const CAT_ICONS = { Salud: "💧", Movimiento: "🏃", Enfoque: "🎯", Bienestar: "🌿", Personal: "⭐" };
const CAT_TITLES = { Salud: "Maestro de la Salud", Movimiento: "Maestro del Movimiento", Enfoque: "Maestro del Enfoque", Bienestar: "Maestro del Bienestar", Personal: "Maestro de lo Personal" };
const CAT_TIERS = [
  { n: 10, name: "Bronce", icon: "🥉", reward: "3 monedas" },
  { n: 50, name: "Plata", icon: "🥈", reward: "huevo Épico" },
  { n: 150, name: "Oro", icon: "🥇", reward: "huevo Legendario y título" },
];
const WEEKDAYS = ["L", "M", "X", "J", "V", "S", "D"];

const MUSIC_TRACKS = [1, 2, 3, 4, 5].map((n) => `./audio/track${n}.mp3`);

const ENCOURAGE = {
  none: ["Cada hábito completado suma experiencia. ¡Tú puedes!", "Empieza por el más pequeño: el impulso hace el resto.", "Hoy es un buen día para avanzar un paso."],
  some: ["¡Buen ritmo! Sigue así.", "Vas encendiendo la llama. Uno más.", "Cada marca cuenta. ¡Adelante!"],
  goal: ["Meta diaria cumplida: tu racha está a salvo. 🔥", "¡Meta cumplida! Lo que sumes ahora es extra."],
  all: ["¡Rutina completada! Hoy has cumplido contigo. 🎉", "Día perfecto. Tu mascota está orgullosa. 🐾"],
};

/* ---------------------------------------------------------
   2. Utilidades
   --------------------------------------------------------- */
const $ = (id) => document.getElementById(id);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const safe = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clampInt = (v, min, max, def) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : def;
};

function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function fromKey(key) { return new Date(key + "T12:00:00"); }
function addDays(key, n) { const d = fromKey(key); d.setDate(d.getDate() + n); return dayKey(d); }
function daysBetween(a, b) { return Math.round((fromKey(b) - fromKey(a)) / 86400000); }
function periodKey(type, d = new Date()) {
  const x = d instanceof Date ? new Date(d) : fromKey(String(d));
  if (type === "month") return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`;
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return dayKey(x);
}
function periodEnd(type, key) {
  if (type === "week") return addDays(key, 6);
  const [y, m] = key.split("-").map(Number);
  return dayKey(new Date(y, m, 0));
}
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
function fmtDate(key, opts = { weekday: "long", day: "numeric", month: "long" }) {
  return cap(fromKey(key).toLocaleDateString("es", opts));
}
const levelOf = (xp) => Math.min(MAX_LEVEL, Math.floor(xp / XP_PER_LEVEL) + 1);
const isDaily = (h) => (h.period || "daily") === "daily";
const cycleType = (h) => (h.period === "weekly" ? "week" : "month");

/* ---------------------------------------------------------
   3. Estado: carga y migración
   --------------------------------------------------------- */
function freshState() {
  return {
    date: dayKey(), habits: DEFAULT_HABITS.map((h) => ({ ...h, period: "daily", done: false, repeatsToday: 0, targetRepeats: 1 })),
    totalXp: 0, totalDone: 0, streak: 0, lastDone: "", history: {}, questDate: "", questClaimed: false,
  };
}

function loadState() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch (_) { s = null; }
  return migrate(s && typeof s === "object" ? s : freshState());
}

function migrate(s) {
  s.date = s.date || dayKey();
  s.habits = Array.isArray(s.habits) ? s.habits : [];
  s.habits.forEach((h) => {
    if (Array.isArray(h.days) && (h.days.length === 0 || h.days.length === 7)) delete h.days;
    h.period = h.period || "daily";
    h.targetRepeats = h.targetRepeats || 1;
    if (isDaily(h)) { h.done = !!h.done; h.repeatsToday = h.repeatsToday || (h.done ? h.targetRepeats : 0); }
    h.category = h.category || "Personal";
  });
  s.missions = s.missions || [];
  s.habitTab = s.habitTab || "daily";
  s.recurringMissions = s.recurringMissions || [];
  s.shopItems = (s.shopItems || []).map((i) => ({ ...i, purchasedCount: i.purchasedCount || 0, deleted: !!i.deleted }));
  s.inventory = s.inventory || [];
  s.history = s.history || {};
  s.totalXp = s.totalXp || 0;
  s.totalDone = s.totalDone || 0;
  s.streak = s.streak || 0;
  s.coins = s.coins || 0;
  s.coinClaims = s.coinClaims || {};
  s.weekClaims = s.weekClaims || {};
  s.monthMarks = s.monthMarks || {};
  s.maxCombo = s.maxCombo || 0;
  s.periodicCompleted = s.periodicCompleted || 0;
  s.extraTitleSlot = !!s.extraTitleSlot;
  s.qualifiedTitles = s.qualifiedTitles || {};
  s.completedMissions = s.completedMissions || 0;
  s.daysAtGoal = s.daysAtGoal || 0;
  s.currentWeekDays = s.currentWeekDays || {};
  s.streakClaims = s.streakClaims || {};
  s.streakRun = s.streakRun || 1;
  s.purchasedFrames = s.purchasedFrames || [];
  s.equippedFrame = s.equippedFrame || "";
  s.recoveryPurchases = s.recoveryPurchases || [];
  s.shopTab = s.shopTab || "titles";
  s.collectionTab = s.collectionTab || "titles";
  s.diary = s.diary || {};
  s.diaryCursor = s.diaryCursor || dayKey();
  s.diarySelected = s.diarySelected || dayKey();
  s.missionArchive = s.missionArchive || [];
  s.catTiers = s.catTiers || {};
  s.eggPurchases = s.eggPurchases || {};
  s.challengeClaims = s.challengeClaims || {};
  s.reminders = s.reminders || { enabled: false, morning: "09:00", night: "21:00", morningOn: true, nightOn: true };
  if (!s.catCount) s.catCount = backfillCategories(s);

  // Títulos: sólo se retiran los títulos antiguos; los de rango comprados se conservan.
  s.purchasedTitles = (s.purchasedTitles || []).filter((t) => !RETIRED_TITLES.includes(t));
  s.equippedTitles = (s.equippedTitles || []).filter((t) => !RETIRED_TITLES.includes(t));
  if (!s.purchasedTitles.includes("Aspirante")) s.purchasedTitles.unshift("Aspirante");
  if (!s.equippedTitles.length) s.equippedTitles.push("Aspirante");

  const a = (s.audio = s.audio || {});
  a.music = a.music ?? 18;
  a.musicOn = !!a.musicOn;
  a.shuffle = a.shuffle !== false;
  a.sfx = a.sfx !== false;
  a.haptics = a.haptics !== false;
  a.particles = a.particles !== false;
  a.reduceMotion = !!a.reduceMotion;
  a.musicMode = a.musicMode || "theme";

  const p = (s.profile = s.profile || {});
  p.name = p.name || "Aventurero";
  p.avatar = p.avatar || "🌱";
  p.image = p.image || "";
  p.description = p.description || "";
  p.birthday = p.birthday || "";
  p.birthdayPrivacy = p.birthdayPrivacy || "private";
  p.visibility = p.visibility || { description: "private", level: "private", xp: "private", coins: "private", streak: "private", completed: "private" };
  p.background = p.background || "";
  p.banner = p.banner || "";
  p.cosmeticsOwned = p.cosmeticsOwned || [];
  p.theme = "medieval";

  const ps = (s.petSystem = s.petSystem || {});
  ps.eggs = (ps.eggs || []).filter((e) => e.id !== "egg-test");
  ps.pets = ps.pets || [];
  ps.incubatorSlots = ps.incubatorSlots || 1;
  ps.activeEggIds = (ps.activeEggIds || []).filter((id) => ps.eggs.some((e) => e.id === id));
  ps.tab = ps.tab || "eggs";
  ps.lastDailyProgress = ps.lastDailyProgress || {};
  ps.claimedStreakMilestones = ps.claimedStreakMilestones || {};
  if (!ps.eggs.length && !ps.pets.length) {
    ps.eggs.push({ id: "egg-initial", species: "brotin", rarity: "comun", progress: 0, createdAt: dayKey(), source: "initial" });
  }
  if (!ps.activeEggIds.length && ps.eggs.length) ps.activeEggIds = [ps.eggs[0].id];
  ps.eggs.forEach((e) => { e.rarity = RARITY[e.rarity] ? e.rarity : "comun"; e.goal = e.goal || RARITY[e.rarity].days; if (!SPECIES[e.species]) e.species = SPECIES_BY_RARITY[e.rarity]; });
  // Los dragones se retiraron del juego: se eliminan los que ya nacieron.
  ps.pets = ps.pets.filter((d) => SPECIES[d.species]);
  ps.pets.forEach((d) => { d.rarity = SPECIES[d.species].rarity; d.growth = Math.min(PET_MAX, d.growth || 0); });
  if (!ps.pets.some((d) => d.id === ps.companionId)) ps.companionId = ps.pets[0]?.id || "";
  ps.initialized = true;
  return s;
}

/* Para usuarios antiguos: cuenta hábitos completados por categoría a partir del diario. */
function backfillCategories(s) {
  const byName = {};
  (s.habits || []).forEach((h) => (byName[h.name] = h.category || "Personal"));
  const count = {};
  Object.values(s.diary || {}).forEach((d) => (d.events || []).forEach((e) => {
    const m = /^(Completaste el hábito|Completaste la misión (?:semanal|mensual)): (.+)$/.exec(e.text || "");
    if (m && byName[m[2]]) count[byName[m[2]]] = (count[byName[m[2]]] || 0) + 1;
  }));
  return count;
}

let state = loadState();
let ui = { view: "today", undo: null, previewBg: null, cosmeticTab: "background" };

/* ---------------------------------------------------------
   4. Guardado, diario y avisos
   --------------------------------------------------------- */
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch (e) { toast("No se pudo guardar: el almacenamiento está lleno.", "⚠️"); }
  queueCloudSave();
}

function logEvent(text, kind = "event", xp = 0, coins = 0, hid) {
  const d = state.date || dayKey();
  const entry = state.diary[d] || (state.diary[d] = { events: [], note: "" });
  const ev = { at: new Date().toISOString(), text, kind, xp, coins };
  if (hid) ev.hid = hid;
  entry.events.push(ev);
}

function toast(msg, icon = "✨", action) {
  const box = $("toasts");
  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = `<span class="t-ico">${icon}</span><span class="t-msg"></span>`;
  el.querySelector(".t-msg").textContent = msg;
  if (action) {
    const b = document.createElement("button");
    b.className = "t-act"; b.type = "button"; b.textContent = action.label;
    b.onclick = () => { action.run(); dismiss(); };
    el.appendChild(b);
  }
  box.appendChild(el);
  while (box.children.length > 3) box.firstChild.remove();
  let gone = false;
  function dismiss() {
    if (gone) return; gone = true;
    el.classList.add("out");
    setTimeout(() => el.remove(), 300);
  }
  setTimeout(dismiss, action ? 5000 : 2600);
  return dismiss;
}

function openSheet(id) {
  const d = $(id);
  if (d && !d.open) d.showModal();
  positionPills(d);
  return d;
}
function closeSheet(id) { const d = typeof id === "string" ? $(id) : id; if (d && d.open) d.close(); }

function alertDialog(title, message) {
  $("noticeTitle").textContent = title;
  $("noticeText").textContent = message;
  $("noticeActions").innerHTML = '<button type="button" class="btn" data-close>Entendido</button>';
  FX.feedback("error");
  openSheet("noticeDialog");
}

function confirmDialog(title, message, okLabel, onOk) {
  $("noticeTitle").textContent = title;
  $("noticeText").textContent = message;
  $("noticeActions").innerHTML = `<button type="button" class="ghost" data-close>Cancelar</button><button type="button" class="btn" id="confirmOk">${safe(okLabel)}</button>`;
  $("confirmOk").onclick = () => { closeSheet("noticeDialog"); onOk(); };
  openSheet("noticeDialog");
}

/* ---------------------------------------------------------
   5. Recompensas: XP, monedas, niveles
   --------------------------------------------------------- */
function gainXp(n, srcEl) {
  const before = levelOf(state.totalXp);
  state.totalXp = Math.max(0, state.totalXp + n);
  const after = levelOf(state.totalXp);
  if (n > 0 && srcEl) {
    const r = srcEl.getBoundingClientRect();
    FX.floatText(r.left + r.width / 2, r.top, `+${n} XP`);
  }
  if (after > before) setTimeout(() => celebrateLevel(after), 650);
}

function celebrateLevel(level) {
  const rank = activeRank();
  $("levelUpNum").textContent = level;
  $("levelUpText").textContent = `Nivel ${level} · Rango ${rank.rank} · ${rank.name}. ¡Tu constancia te hace más fuerte!`;
  FX.feedback("levelup");
  FX.confetti(120);
  openSheet("levelUpDialog");
  logEvent(`Subiste al nivel ${level}`, "level-up");
}

function addCoins(n, reason, icon = "🪙") {
  state.coins += n;
  logEvent(`${reason}: +${n} monedas`, "coins", 0, n);
  toast(`${reason}: +${n} monedas`, icon);
  FX.feedback("coin");
  bumpChip("coinChip");
}

function awardCoinsOnce(key, n, reason) {
  if (state.coinClaims[key]) return false;
  state.coinClaims[key] = true;
  addCoins(n, reason);
  return true;
}

function bumpCategory(cat, n) {
  const c = CATEGORIES.includes(cat) ? cat : "Personal";
  state.catCount[c] = Math.max(0, (state.catCount[c] || 0) + n);
}

function bumpChip(id) {
  const c = $(id);
  if (!c) return;
  c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump");
}

/* Horario: h.days guarda los días que toca (0 = lunes … 6 = domingo). Sin h.days, toca todos los días. */
const weekdayOf = (key) => (fromKey(key).getDay() + 6) % 7;
const isScheduled = (h, key = state.date) => !Array.isArray(h.days) || h.days.includes(weekdayOf(key));
function dailyHabits(key = state.date) { return state.habits.filter((h) => isDaily(h) && isScheduled(h, key)); }
function dailyGoalCount(key) { return Math.max(1, Math.ceil(dailyHabits(key).length * 0.6)); }
function dailyDoneCount() { return dailyHabits().filter((h) => h.done).length; }
const isRestDay = (key = state.date) => state.habits.some(isDaily) && dailyHabits(key).length === 0;
function daysLabel(days) {
  if (!Array.isArray(days)) return "Todos los días";
  const k = days.slice().sort().join("");
  if (k === "01234") return "Lun a vie";
  if (k === "56") return "Fines de semana";
  return days.slice().sort().map((d) => WEEKDAYS[d]).join(" · ");
}

function activeRank(s = state) {
  let r = RANGE_TITLES[0];
  const lv = levelOf(s.totalXp);
  for (const t of RANGE_TITLES) if (s.totalXp >= t.xp && lv >= t.level && (!t.check || t.check(s))) r = t;
  return r;
}

/* Recompensas automáticas: se revisan tras cada acción relevante. */
function checkRewards() {
  const today = state.date;
  if (dailyHabits().length && dailyDoneCount() >= dailyGoalCount()) awardCoinsOnce("daily:" + today, 1, "Meta diaria");
  const run = state.streakRun;
  [[3, 3, "Racha de 3 días"], [7, 7, "Racha de 7 días"], [14, 12, "Racha de 14 días"]].forEach(([d, c, label]) => {
    if (state.streak >= d && !state.streakClaims[`${d}:${run}`]) {
      state.streakClaims[`${d}:${run}`] = true;
      awardCoinsOnce(`streak:${d}:${run}`, c, label);
    }
  });
  if (state.streak > 14 && state.streak % 7 === 0) {
    const k = `weekly:${run}:${state.streak}`;
    if (!state.streakClaims[k]) { state.streakClaims[k] = true; awardCoinsOnce("streak:" + k, 5, "Hito de racha semanal"); }
  }
  if (state.habits.length >= 3 && state.maxCombo >= 3) awardCoinsOnce("combo:" + today, 1, "Combo diario");
  [10, 25, 50, 100, 250].forEach((m) => {
    const k = "habits:" + m;
    if (state.totalDone >= m && !state.monthMarks[k]) {
      state.monthMarks[k] = true;
      addCoins(m < 50 ? 2 : 5, `Hito de ${m} completados`);
    }
  });
  SPECIAL_TITLES.forEach((t) => { if (t.check(state)) state.qualifiedTitles[t.name] = true; });

  // Logros por categoría (bronce, plata, oro)
  CATEGORIES.forEach((cat) => {
    const n = state.catCount[cat] || 0;
    let tier = state.catTiers[cat] ?? -1;
    while (tier + 1 < CAT_TIERS.length && n >= CAT_TIERS[tier + 1].n) {
      tier++;
      state.catTiers[cat] = tier;
      const t = CAT_TIERS[tier];
      logEvent(`Logro ${t.name} de ${cat}`, "achievement");
      if (tier === 0) addCoins(3, `Logro ${t.name} · ${cat}`, t.icon);
      if (tier === 1) giveEgg("epico", `Logro ${t.name} · ${cat}`);
      if (tier === 2) {
        giveEgg("legendario", `Logro ${t.name} · ${cat}`);
        if (!state.purchasedTitles.includes(CAT_TITLES[cat])) state.purchasedTitles.push(CAT_TITLES[cat]);
        toast(`Nuevo título: ${CAT_TITLES[cat]}`, "🏷️");
      }
    }
  });
  // Huevo mítico por completar todos los logros
  if (!state.mythicAllClaimed && ACHIEVEMENTS.every((a) => a.check(state)) && CATEGORIES.every((c) => (state.catTiers[c] ?? -1) >= 2)) {
    state.mythicAllClaimed = true;
    giveEgg("mitico", "Todos los logros completados");
  }

  // Misión diaria: 3 hábitos diarios
  if (dailyDoneCount() >= 3 && !state.questClaimed) {
    state.questClaimed = true;
    gainXp(30, $("questReward"));
    logEvent("Recompensa de la misión de hoy", "xp-reward", 30, 0);
    toast("¡Misión de hoy cumplida! +30 XP", "🎯");
    $("questCard")?.classList.add("claimed");
  }
}

/* ---------------------------------------------------------
   6. Cambio de día y racha
   --------------------------------------------------------- */
function closeDay(key) {
  const entry = state.diary[key] || (state.diary[key] = { events: [], note: "" });
  entry.closed = true;
  if (isRestDay(key)) {
    // Día sin hábitos programados: descanso, la racha no se rompe.
    state.history[key] = state.history[key] === true ? true : "rest";
    if (state.streak > 0 && state.lastDone && state.lastDone < key) state.lastDone = key;
    entry.incomplete = [];
    return;
  }
  const valid = dailyHabits(key).length > 0 && dailyDoneCount() >= dailyGoalCount(key);
  entry.incomplete = dailyHabits(key).filter((h) => !h.done).map((h) => ({ type: "hábito diario", name: h.name }));
  if (valid) {
    state.history[key] = true;
    return;
  }
  // Poder del Fénix: protege la racha una vez al mes, antes de gastar una recuperación.
  if (companionPower()?.shield && state.streak > 0 && state.phoenixMonth !== key.slice(0, 7)) {
    state.phoenixMonth = key.slice(0, 7);
    state.history[key] = "protected";
    state.lastDone = key;
    state.lastValidDay = key;
    logEvent("El Fénix protegió tu racha: día salvado", "streak-protection");
    setTimeout(() => toast("El Fénix renació y protegió tu racha", "🔥"), 800);
    return;
  }
  const rescue = state.inventory.find((u) => u.itemId === "streak-recovery" && !u.redeemedAt);
  if (rescue && state.streak > 0) {
    rescue.redeemedAt = new Date().toISOString();
    state.history[key] = "protected";
    state.protectedRestDays = state.protectedRestDays || {};
    state.protectedRestDays[key] = true;
    state.lastDone = key;
    state.lastValidDay = key;
    logEvent("Recuperación de racha usada automáticamente: día protegido", "streak-protection");
    setTimeout(() => toast("Día protegido: tu racha sigue a salvo", "🛡️"), 800);
  } else state.history[key] = false;
}

function rollover() {
  const today = dayKey();
  let changed = false;
  state.habits.filter((h) => !isDaily(h)).forEach((h) => {
    h.cycles = h.cycles || {};
    const pk = periodKey(cycleType(h));
    const prev = h.currentPeriod;
    if (!prev) { h.currentPeriod = pk; changed = true; }
    else if (prev !== pk) {
      const c = h.cycles[prev] || (h.cycles[prev] = { done: false, rewardPaid: false });
      if (!c.closed) {
        c.closed = true;
        const end = periodEnd(cycleType(h), prev);
        const entry = state.diary[end] || (state.diary[end] = { events: [], note: "" });
        entry.events.push({ at: new Date().toISOString(), text: `Cierre de misión ${h.period === "weekly" ? "semanal" : "mensual"}: ${h.name} — ${c.done ? "completada" : "no completada"}`, kind: "period-close", xp: 0, coins: 0 });
      }
      h.currentPeriod = pk;
      changed = true;
    }
  });
  if (state.date !== today) {
    if (state.date) closeDay(state.date);
    state.date = today;
    state.maxCombo = 0;
    dailyHabits().forEach((h) => { h.repeatsToday = 0; h.done = false; });
    state.questClaimed = false;
    changed = true;
  }
  // La racha se rompe si entre el último día válido y hoy hubo un día con hábitos sin cumplir.
  if (state.streak > 0 && state.lastDone && daysBetween(state.lastDone, today) > 1) {
    let broken = false;
    for (let d = addDays(state.lastDone, 1); d < today; d = addDays(d, 1)) {
      const h = state.history[d];
      if (h === true || h === "protected" || h === "rest") continue;
      if (isRestDay(d)) { state.history[d] = "rest"; continue; }
      broken = true; break;
    }
    if (broken) {
      logEvent(`La racha de ${state.streak} días terminó`, "streak-end");
      state.streak = 0;
      state.streakRun = (state.streakRun || 1) + 1;
    } else state.lastDone = addDays(today, -1);
    changed = true;
  }
  if (changed) save();
}

function onDailyGoalReached() {
  state.history[state.date] = true;
  if (!state.currentWeekDays[state.date]) {
    state.currentWeekDays[state.date] = true;
    state.daysAtGoal++;
    weeklyGoalCheck(state.date);
  }
  if (!state.petSystem.lastDailyProgress[state.date]) {
    state.petSystem.lastDailyProgress[state.date] = true;
    progressActiveEggs(1);
    growPets(1);
    if (companionPower()?.coin) addCoins(companionPower().coin, `Poder de ${speciesOf(companion()).name}`, speciesOf(companion()).icon);
  }
  if (state.lastDone !== state.date) {
    const yesterday = addDays(state.date, -1);
    state.streak = state.lastDone === yesterday ? state.streak + 1 : 1;
    state.bestStreak = Math.max(state.bestStreak || 0, state.streak);
    state.lastDone = state.date;
    state.lastValidDay = state.date;
    $("streak")?.closest(".stat")?.classList.add("hot");
    setTimeout(offerStreakEggMilestone, 900);
  }
}

function weeklyGoalCheck(key) {
  const wk = periodKey("week", key);
  const count = Object.keys(state.currentWeekDays).filter((d) => periodKey("week", d) === wk).length;
  if (count >= 5 && !state.weekClaims[wk]) {
    state.weekClaims[wk] = true;
    addCoins(5, "Meta semanal cumplida");
    queueReveal({ kind: "chest", rarity: rollChest() });
  }
}

/* ---------------------------------------------------------
   7. Hábitos
   --------------------------------------------------------- */
function habitProgress(h) {
  if (isDaily(h)) return { n: Math.min(h.repeatsToday || 0, h.targetRepeats || 1), t: h.targetRepeats || 1, done: !!h.done, locked: false };
  const c = h.cycles?.[periodKey(cycleType(h))] || {};
  return { n: Math.min(c.progress || 0, h.targetRepeats || 1), t: h.targetRepeats || 1, done: !!c.done, locked: !!c.done };
}

function bumpHabit(id, btn) {
  const h = state.habits.find((x) => x.id === id);
  if (!h) return;
  const card = btn?.closest(".task");
  if (isDaily(h)) {
    const target = h.targetRepeats || 1;
    if (h.done) { FX.feedback("pop"); card?.classList.remove("just-done"); void card?.offsetWidth; card?.classList.add("just-done"); return; }
    h.repeatsToday = Math.min(target, (h.repeatsToday || 0) + 1);
    h.done = h.repeatsToday >= target;
    if (!h.done) {
      logEvent(`Marcaste ${h.name}: ${h.repeatsToday}/${target} veces hoy`, "habit-repeat");
      FX.feedback("tick");
    } else {
      state.totalDone++;
      state.maxCombo = (state.maxCombo || 0) + 1;
      bumpCategory(h.category, 1);
      h.xpAwarded = withPetBonus(h.xp, h.category);
      logEvent(`Completaste el hábito: ${h.name}`, "habit-complete", h.xpAwarded, 0, h.id);
      gainXp(h.xpAwarded, btn);
      completeFx(btn);
      const doneNow = dailyDoneCount();
      if (doneNow >= dailyGoalCount()) onDailyGoalReached();
      if (doneNow === dailyHabits().length) perfectDay();
    }
  } else {
    const pk = periodKey(cycleType(h));
    h.cycles = h.cycles || {};
    const c = h.cycles[pk] || (h.cycles[pk] = { progress: 0, rewardPaid: false, reversed: false, done: false });
    if (c.done) { FX.feedback("pop"); card?.classList.remove("just-done"); void card?.offsetWidth; card?.classList.add("just-done"); toast("Meta del ciclo completada. Usa − si te equivocaste.", "✅"); return; }
    c.progress = Math.min(h.targetRepeats || 1, (c.progress || 0) + 1);
    const label = h.period === "weekly" ? "semanal" : "mensual";
    if (c.progress >= (h.targetRepeats || 1)) {
      Object.assign(c, { done: true, rewardPaid: true, xp: withPetBonus(h.xp, h.category), coins: h.coins || 0, completedAt: new Date().toISOString() });
      state.totalDone++;
      state.periodicCompleted++;
      bumpCategory(h.category, 1);
      logEvent(`Completaste la misión ${label}: ${h.name}`, "periodic-complete", c.xp, c.coins, h.id);
      gainXp(c.xp, btn);
      completeFx(btn);
      if (c.coins) addCoins(c.coins, `Misión ${label}`);
    } else {
      logEvent(`Progreso ${label}: ${h.name} ${c.progress}/${h.targetRepeats || 1}`, "periodic-progress");
      FX.feedback("tick");
    }
  }
  checkRewards();
  save();
  render();
  if (h.done || habitProgress(h).done) {
    const fresh = document.querySelector(`.task[data-id="${CSS.escape(id)}"]`);
    fresh?.classList.add("just-done");
  }
}

function completeFx(btn) {
  FX.feedback("complete");
  if (btn) {
    const r = btn.getBoundingClientRect();
    FX.burst(r.left + r.width / 2, r.top + r.height / 2, 26);
  }
  bumpChip("levelChip");
}

function perfectDay() {
  if (state.lastPerfectDay === state.date) return;
  state.lastPerfectDay = state.date;
  state.perfectDays = (state.perfectDays || 0) + 1;
  logEvent("¡Día perfecto! Completaste todos tus hábitos diarios", "perfect-day");
  setTimeout(() => {
    FX.feedback("allDone");
    FX.confetti(160);
    toast("¡Rutina completada! Día perfecto", "🎉");
  }, 450);
}

function minusHabit(id) {
  const h = state.habits.find((x) => x.id === id);
  if (!h) return;
  if (!isDaily(h)) return minusPeriodic(h);
  if (!(h.repeatsToday > 0)) return;
  const target = h.targetRepeats || 1;
  const wasDone = !!h.done;
  h.repeatsToday--;
  h.done = h.repeatsToday >= target;
  if (wasDone && !h.done) {
    const xpBack = h.xpAwarded ?? h.xp;
    gainXp(-xpBack);
    state.totalDone = Math.max(0, state.totalDone - 1);
    state.maxCombo = Math.max(0, (state.maxCombo || 0) - 1);
    bumpCategory(h.category, -1);
    logEvent(`Desmarcaste el hábito diario: ${h.name}`, "habit-uncheck", -xpBack, 0, h.id);
  } else logEvent(`Quitaste una repetición de ${h.name}; ahora ${h.repeatsToday}/${target}`, "habit-repeat");
  FX.feedback("undo");
  save();
  render();
}

/* Quita una repetición de una misión semanal/mensual y, si estaba completada, devuelve su recompensa. */
function minusPeriodic(h) {
  const pk = periodKey(cycleType(h));
  const c = h.cycles?.[pk];
  if (!c || !(c.progress > 0)) return;
  const label = h.period === "weekly" ? "semanal" : "mensual";
  if (c.done) {
    const xp = c.xp ?? h.xp, coins = c.coins || 0;
    gainXp(-xp);
    state.coins = Math.max(0, state.coins - coins);
    state.totalDone = Math.max(0, state.totalDone - 1);
    state.periodicCompleted = Math.max(0, state.periodicCompleted - 1);
    bumpCategory(h.category, -1);
    Object.assign(c, { done: false, rewardPaid: false, reversed: false, xp: 0, coins: 0 });
    logEvent(`Desmarcaste la misión ${label}: ${h.name}`, "periodic-uncheck", -xp, -coins, h.id);
  } else logEvent(`Quitaste progreso de ${h.name}`, "periodic-progress");
  c.progress = Math.max(0, c.progress - 1);
  FX.feedback("undo");
  save();
  render();
}

function deleteHabit(id) {
  const i = state.habits.findIndex((x) => x.id === id);
  if (i < 0) return;
  const [removed] = state.habits.splice(i, 1);
  save();
  const card = document.querySelector(`.task[data-id="${CSS.escape(id)}"]`);
  const finish = () => render();
  if (card && !FX.still()) { card.classList.add("removing"); setTimeout(finish, 300); } else finish();
  FX.feedback("pop");
  toast(`«${removed.name}» eliminado`, "🗑️", {
    label: "Deshacer",
    run: () => { state.habits.splice(Math.min(i, state.habits.length), 0, removed); save(); render(); FX.feedback("tick"); },
  });
}

/* ---------------------------------------------------------
   8. Misiones generales y pactos
   --------------------------------------------------------- */
function settlePact(m, completed) {
  if (!m.pact || m.pact.resolved) return;
  if (completed) {
    const bonus = Math.min(5, Math.floor(m.pact.amount * 0.2));
    state.coins += m.pact.amount + bonus;
    logEvent(`Pacto cumplido: recuperaste ${m.pact.amount} y ganaste ${bonus} monedas extra`, "coins", 0, m.pact.amount + bonus);
    toast(`Pacto cumplido: +${m.pact.amount + bonus} monedas`, "🤝");
    FX.feedback("coin");
  } else {
    logEvent(`Pacto fallido: perdiste ${m.pact.amount} monedas comprometidas`, "pact-failed");
    toast(`El pacto «${m.name}» venció: se perdió la apuesta`, "💔");
  }
  Object.assign(m.pact, { resolved: true, result: completed ? "completed" : "failed", resolvedAt: new Date().toISOString() });
}

function settleExpiredPacts() {
  const today = dayKey();
  let any = false;
  state.missions.forEach((m) => { if (m.pact && !m.pact.resolved && m.due < today) { settlePact(m, false); any = true; } });
  if (any) save();
}

function completeMission(id, btn) {
  const i = state.missions.findIndex((m) => m.id === id);
  if (i < 0) return;
  const m = state.missions[i];
  const today = dayKey();
  const before = JSON.parse(JSON.stringify(m));
  const coinsBefore = state.coins;
  if (m.pact && !m.pact.resolved) settlePact(m, today >= m.pact.start && today <= m.due);
  state.missions.splice(i, 1);
  state.totalDone++;
  state.completedMissions++;
  const mxp = withPetBonus(m.xp, null);
  logEvent(`Completaste ${m.type === "challenge" ? "el desafío especial" : "la misión general"}: ${m.name}`, "mission-complete", mxp, 0);
  gainXp(mxp, btn);
  completeFx(btn);
  const challengeCoins = m.type === "challenge" && awardCoinsOnce("challenge:" + m.id, 3, "Desafío especial") ? 3 : 0;
  state.missionArchive.unshift({ mission: before, completedAt: new Date().toISOString(), day: today, xp: mxp, coinsGained: state.coins - coinsBefore, challengeCoins });
  state.missionArchive = state.missionArchive.slice(0, 30);
  toast(`¡Misión completada! +${mxp} XP`, "🏆", { label: "Deshacer", run: () => uncompleteMission(before.id) });
  checkRewards();
  save();
  const card = btn?.closest(".task");
  if (card && !FX.still()) { card.classList.add("removing"); setTimeout(render, 320); } else render();
}

/* Devuelve una misión completada a pendientes y revierte sus recompensas. */
function uncompleteMission(id) {
  const k = state.missionArchive.findIndex((a) => a.mission.id === id);
  if (k < 0) return;
  const [a] = state.missionArchive.splice(k, 1);
  const m = a.mission;
  gainXp(-a.xp);
  state.coins = Math.max(0, state.coins - (a.coinsGained || 0));
  if (a.challengeCoins) delete state.coinClaims["challenge:" + m.id];
  state.totalDone = Math.max(0, state.totalDone - 1);
  state.completedMissions = Math.max(0, state.completedMissions - 1);
  state.missions.push(m);
  logEvent(`Desmarcaste ${m.type === "challenge" ? "el desafío especial" : "la misión general"}: ${m.name}`, "mission-uncheck", -a.xp, -(a.coinsGained || 0));
  FX.feedback("undo");
  save();
  render();
  toast("Misión devuelta a pendientes", "↩️");
}

function deleteMission(id) {
  const m = state.missions.find((x) => x.id === id);
  if (!m) return;
  if (m.pact && !m.pact.resolved) {
    alertDialog("Pacto activo", "No puedes borrar una misión mientras su pacto esté activo. Se resuelve al completarla o al vencer el plazo.");
    return;
  }
  confirmDialog("¿Eliminar misión?", `«${m.name}» se eliminará sin dar recompensa.`, "Eliminar", () => {
    state.missions = state.missions.filter((x) => x.id !== id);
    logEvent(`Eliminaste la misión: ${m.name}`, "mission-delete");
    save();
    render();
  });
}

function cancelPact(id) {
  const m = state.missions.find((x) => x.id === id);
  if (!m?.pact || m.pact.resolved) return;
  if (dayKey() >= m.pact.start) { alertDialog("Pacto iniciado", "Una vez iniciado, el pacto no se puede cancelar."); return; }
  state.coins += m.pact.amount;
  Object.assign(m.pact, { resolved: true, result: "cancelled", resolvedAt: new Date().toISOString() });
  logEvent(`Cancelaste el pacto de ${m.name}; se devolvieron ${m.pact.amount} monedas`, "coins", 0, m.pact.amount);
  save();
  render();
  toast("Pacto cancelado; apuesta devuelta", "↩️");
}

/* ---------------------------------------------------------
   9. Mascotas
   --------------------------------------------------------- */
const eggGoal = (e) => e.goal || RARITY[e.rarity || "comun"].days;
const rarityOf = (x) => RARITY[x?.rarity] || RARITY.comun;
const rarityTag = (x) => `<span class="tag rarity ${rarityOf(x).cls}">${rarityOf(x).name}</span>`;

/* Entrega un huevo nuevo y muestra la animación de revelado. */
function giveEgg(rarity, reason, silent) {
  const r = RARITY[rarity] ? rarity : "comun";
  const ps = state.petSystem;
  const egg = { id: "egg-" + Date.now() + "-" + Math.random().toString(16).slice(2, 6), species: SPECIES_BY_RARITY[r], rarity: r, goal: RARITY[r].days, progress: 0, createdAt: dayKey(), source: reason };
  ps.eggs.push(egg);
  if (ps.activeEggIds.length < ps.incubatorSlots) ps.activeEggIds.push(egg.id);
  logEvent(`Recibiste un huevo ${RARITY[r].name}: ${reason}`, "egg");
  if (!silent) queueReveal({ kind: "egg", rarity: r, reason });
  return egg;
}

function rollChest() {
  const total = CHEST_ODDS.reduce((a, [, w]) => a + w, 0);
  let x = Math.random() * total;
  for (const [r, w] of CHEST_ODDS) { if ((x -= w) < 0) return r; }
  return "comun";
}

/* Cola de animaciones de recompensa (cofres y huevos) para no encimarlas. */
const revealQueue = [];
function queueReveal(item) {
  revealQueue.push(item);
  if (revealQueue.length === 1) setTimeout(showNextReveal, 700);
}
function showNextReveal() {
  const item = revealQueue[0];
  if (!item) return;
  const d = $("revealDialog");
  const r = RARITY[item.rarity] || RARITY.comun;
  d.dataset.stage = item.kind === "chest" ? "closed" : "egg";
  d.className = `sheet center reveal ${r.cls}`;
  $("revealTitle").textContent = item.kind === "chest" ? "¡Cofre semanal!" : "¡Nuevo huevo!";
  $("revealText").textContent = item.kind === "chest" ? "Cumpliste 5 días esta semana. Toca el cofre para abrirlo." : `${item.reason}. Dentro hay un ${SPECIES[SPECIES_BY_RARITY[item.rarity]].name}.`;
  $("revealObj").innerHTML = item.kind === "chest" ? '<span class="chest">🎁</span>' : spriteHtml({ rarity: item.rarity, progress: 0, goal: 1 }, 140, true);
  $("revealRarity").textContent = item.kind === "chest" ? "" : r.name;
  $("revealRarity").style.color = r.color;
  $("revealBtn").textContent = item.kind === "chest" ? "Abrir" : "¡Genial!";
  openSheet("revealDialog");
  if (item.kind !== "chest") celebrateRarity(item.rarity);
}
function celebrateRarity(rarity) {
  const idx = RARITY_ORDER.indexOf(rarity);
  FX.feedback(idx >= 2 ? "levelup" : "complete");
  if (idx >= 2) FX.confetti(60 + idx * 30);
  const o = $("revealObj").getBoundingClientRect();
  FX.burst(o.left + o.width / 2, o.top + o.height / 2, 20 + idx * 10);
}
function onRevealClosed() {
  const d = $("revealDialog");
  const item = revealQueue.shift();
  if (item && item.kind === "chest" && d.dataset.stage === "closed") {
    giveEgg(item.rarity, "Cofre semanal", true);
    toast(`El cofre tenía un huevo ${RARITY[item.rarity].name}`, "🎁");
    save(); render();
  }
  d.dataset.stage = "";
  if (revealQueue.length) setTimeout(showNextReveal, 400);
}
function revealAction() {
  const item = revealQueue[0];
  const d = $("revealDialog");
  if (item && item.kind === "chest" && d.dataset.stage === "closed") {
    d.dataset.stage = "opening";
    $("revealObj").classList.add("shake");
    FX.feedback("chest");
    setTimeout(() => {
      $("revealObj").classList.remove("shake");
      const r = item.rarity;
      const egg = giveEgg(r, "Cofre semanal", true);
      save(); render();
      const R = RARITY[r];
      d.className = `sheet center reveal ${R.cls}`;
      d.dataset.stage = "egg";
      $("revealTitle").textContent = "¡Dentro había un huevo!";
      $("revealText").textContent = `Huevo de ${speciesOf(egg).name}. Incubación: ${egg.goal} días con meta cumplida.`;
      $("revealObj").innerHTML = spriteHtml(egg, 140, true);
      $("revealRarity").textContent = R.name;
      $("revealRarity").style.color = R.color;
      $("revealBtn").textContent = "¡Genial!";
      celebrateRarity(r);
    }, 1100);
    return;
  }
  if (d.dataset.stage === "opening") return;
  closeSheet("revealDialog");
}

function progressActiveEggs(n = 1) {
  const ps = state.petSystem;
  ps.eggs.filter((e) => ps.activeEggIds.includes(e.id)).forEach((e) => {
    e.progress = Math.min(eggGoal(e), e.progress + n);
    if (e.progress >= eggGoal(e)) {
      ps.eggs = ps.eggs.filter((x) => x.id !== e.id);
      ps.activeEggIds = ps.activeEggIds.filter((id) => id !== e.id);
      const sp = speciesOf(e);
      const pet = { id: "pet-" + Date.now() + "-" + Math.random().toString(16).slice(2, 6), species: speciesId(e), rarity: sp.rarity, number: ps.pets.length + 1, bornAt: dayKey(), growth: 0 };
      ps.pets.push(pet);
      if (!companion()) ps.companionId = pet.id;
      logEvent(`Eclosionó ${sp.name} (${rarityOf(e).name})`, "pet-hatch");
      setTimeout(() => { toast(`¡Eclosionó ${sp.name}!`, sp.icon); FX.confetti(90); FX.feedback("levelup"); }, 1200);
    }
  });
  if (!ps.activeEggIds.length && ps.eggs.length) ps.activeEggIds = [ps.eggs[0].id];
  if ($("petsDialog").open) renderPets();
}

function growPets(n = 1) {
  state.petSystem.pets.forEach((d) => {
    const before = petFrame(d).stage;
    d.growth = Math.min(PET_MAX, (d.growth || 0) + n);
    const fr = petFrame(d);
    if (fr.stage > before) setTimeout(() => toast(`${speciesOf(d).name} creció: ahora es ${fr.stageName.toLowerCase()}`, speciesOf(d).icon), 1600);
  });
}

function milestoneRarity(r) {
  if (r === 7) return "raro";
  if (r === 14) return "epico";
  if (r === 30) return "legendario";
  if (r === 100) return "mitico";
  if (r > 30 && (r - 30) % 10 === 0) return "raro";
  return null;
}
function offerStreakEggMilestone() {
  const r = state.streak;
  const rar = milestoneRarity(r);
  if (!rar) return;
  const key = `${state.streakRun || 1}:${r}`;
  if (state.petSystem.claimedStreakMilestones[key]) return;
  state.petSystem.claimedStreakMilestones[key] = true;
  state.petSystem.selectedReward = { key, streak: r, rarity: rar };
  $("streakEggText").textContent = `¡Racha de ${r} días! Elige un huevo ${RARITY[rar].name} o +3 puntos para un huevo que estés incubando.`;
  $("claimEgg").textContent = `Recibir huevo ${RARITY[rar].name}`;
  save();
  FX.feedback("levelup");
  openSheet("streakEggDialog");
}

/* ---------------------------------------------------------
   10. Escenario (fondo + tema)
   --------------------------------------------------------- */
let currentSceneId = null;
function applyTheme(bgId) {
  const id = bgId && THEMES[bgId] ? bgId : "";
  if (id === currentSceneId) return;
  currentSceneId = id;
  const th = THEMES[id];
  const body = document.body.style;
  body.setProperty("--accent", th.accent);
  body.setProperty("--accent-2", th.accent2);
  body.setProperty("--accent-rgb", th.rgb);
  body.setProperty("--accent-deep", `color-mix(in srgb, ${th.accent} 62%, #12060a)`);
  const img = $("sceneImg");
  const c = PROFILE_COSMETICS.find((x) => x.id === id);
  img.classList.add("swap");
  const apply = () => {
    img.style.backgroundImage = c ? `url("${cosmeticUrl(c)}")` : "";
    img.classList.toggle("has-image", !!c);
    requestAnimationFrame(() => img.classList.remove("swap"));
  };
  if (c && c.path) { const pre = new Image(); pre.onload = pre.onerror = () => setTimeout(apply, 120); pre.src = c.path; }
  else if (c) { img.style.backgroundImage = `url("${cosmeticUrl(c)}")`; setTimeout(apply, 60); }
  else setTimeout(apply, 120);
  FX.setAmbient(th.particles, th.pcolor);
  FX.setVoice(th.voice);
  ThemeExtras.apply(th);
  if (typeof onThemeMusic === "function") onThemeMusic(th.music);
}

/* ---------------------------------------------------------
   11. Render principal
   --------------------------------------------------------- */
function render() {
  rollover();
  settleExpiredPacts();
  renderHeader();
  renderToday();
  renderMissions();
  renderHero();
  if (ui.view === "diary") renderDiary();
  applyTheme(ui.previewBg ?? state.profile.background);
}

function renderHeader() {
  $("todayDate").textContent = cap(new Date().toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long" }));
  FX.countTo($("coinBalance"), state.coins);
  $("levelChipNum").textContent = levelOf(state.totalXp);
}

function renderToday() {
  const daily = dailyHabits();
  const done = dailyDoneCount();
  const all = daily.length;
  const pct = all ? Math.round((done / all) * 100) : 0;
  const goal = dailyGoalCount();
  const circ = 2 * Math.PI * 52;
  $("ringFill").style.strokeDashoffset = String(circ * (1 - pct / 100));
  $("ringFill").classList.toggle("zero", pct === 0);
  $("ringWrap").classList.toggle("complete", all > 0 && done === all);
  FX.countTo($("ringPct"), pct, "%");
  $("progressText").textContent = `${done} de ${all}`;
  FX.countTo($("todayXp"), daily.filter((h) => h.done).reduce((a, h) => a + (h.xpAwarded ?? h.xp), 0));
  FX.countTo($("streak"), state.streak);
  $("streak").closest(".stat").classList.toggle("hot", state.lastDone === state.date && state.streak > 0);
  FX.countTo($("totalDone"), state.totalDone);

  const mood = all && done === all ? "all" : done >= goal && all ? "goal" : done ? "some" : "none";
  if (ui.mood !== mood) {
    ui.mood = mood;
    $("encourage").textContent = pick(ENCOURAGE[mood]);
    $("heroTitle").textContent = mood === "all" ? "¡Día perfecto!" : mood === "goal" ? "Meta cumplida" : mood === "some" ? "Vas encendido" : "Un paso a la vez";
  }

  const q = Math.min(done, 3);
  $("questCount").textContent = `${q}/3`;
  $("questFill").style.width = (q / 3) * 100 + "%";
  $("questCard").classList.toggle("claimed", !!state.questClaimed);

  // pestañas
  setSegment("habitTabs", "habitTab", state.habitTab);
  const all_ = state.habits.filter((h) => (h.period || "daily") === state.habitTab);
  const list = state.habitTab === "daily" ? all_.filter((h) => isScheduled(h)) : all_;
  const resting = state.habitTab === "daily" ? all_.filter((h) => !isScheduled(h)) : [];
  const tabName = { daily: "hábitos diarios", weekly: "misiones semanales", monthly: "misiones mensuales" }[state.habitTab];
  $("routineSub").textContent = state.habitTab === "daily"
    ? (all ? `Meta diaria: ${goal} de ${all} · ${pct}% completado` : resting.length ? "Hoy es día de descanso 🌙" : "Añade tu primer hábito con ＋")
    : `${list.length} ${tabName} · ciclo actual`;
  $("tasks").innerHTML = (list.length
    ? list.map(habitCard).join("")
    : resting.length ? '<div class="empty"><b>🌙</b>Hoy no te toca ningún hábito.<br>Descansa: tu racha no se rompe.</div>'
    : `<div class="empty"><b>${state.habitTab === "daily" ? "🌱" : "🗓️"}</b>No hay ${tabName} todavía.<br>Pulsa ＋ para crear uno.</div>`) +
    (resting.length ? `<h3 class="list-title">Hoy descansan</h3>` + resting.map((h) => `<article class="task resting" data-act="edit-habit" data-id="${safe(h.id)}" style="--cat:${CATEGORY_COLORS[h.category] || "var(--accent)"}"><div class="check" aria-hidden="true"><span class="lbl">🌙</span></div><div class="taskmain"><div class="title">${safe(h.name)}</div><div class="meta"><span class="tag">${safe(h.category)}</span><span>Toca: ${daysLabel(h.days)}</span></div></div></article>`).join("") : "");

  // semana
  const today = state.date;
  const monday = periodKey("week", today);
  const names = ["L", "M", "X", "J", "V", "S", "D"];
  $("week").innerHTML = names.map((n, i) => {
    const key = addDays(monday, i);
    const hist = state.history[key];
    const hit = hist === true || (key === today && dailyHabits().length && dailyDoneCount() >= goal);
    const rest = hist === "rest" || (!hit && isRestDay(key));
    const cls = [key === today ? "today" : "", hit ? "hit" : "", hist === "protected" ? "prot" : "", rest ? "rest" : "", key > today ? "future" : ""].join(" ");
    return `<div class="day ${cls}"><span>${n}</span><span class="dot">${hist === "protected" ? "🛡️" : hit ? "✓" : rest ? "🌙" : fromKey(key).getDate()}</span></div>`;
  }).join("");
}

function habitCard(h) {
  const p = habitProgress(h);
  const daily = isDaily(h);
  const r = 21, circ = 2 * Math.PI * r;
  const ring = p.t > 1 && !p.done ? `<svg viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="${r}" stroke-dasharray="${circ}" stroke-dashoffset="${circ * (1 - p.n / p.t)}"/></svg>` : "";
  const unit = daily ? "hoy" : h.period === "weekly" ? "esta semana" : "este mes";
  const progressTxt = p.t > 1 ? `<span>${p.n}/${p.t} ${unit}</span>` : `<span>${daily ? "Diario" : h.period === "weekly" ? "Semanal" : "Mensual"}</span>`;
  const coins = !daily && h.coins ? ` · ${h.coins} 🪙` : "";
  const minus = (daily ? h.repeatsToday > 0 : p.n > 0) ? `<button type="button" class="mini-btn" data-act="minus" data-id="${safe(h.id)}" aria-label="Quitar una repetición de ${safe(h.name)}">−</button>` : "";
  return `<article class="task ${p.done ? "done" : ""}" data-id="${safe(h.id)}" style="--cat:${CATEGORY_COLORS[h.category] || "var(--accent)"}">
    <div class="swipe-hint">Eliminar 🗑️</div>
    <button type="button" class="check" data-act="bump" data-id="${safe(h.id)}" aria-label="${p.done ? "Completado" : "Marcar"} ${safe(h.name)}">${ring}<span class="lbl">${p.done ? "✓" : "＋"}</span></button>
    <div class="taskmain" data-act="edit-habit" data-id="${safe(h.id)}">
      <div class="title">${safe(h.name)}</div>
      <div class="meta"><span class="tag">${safe(h.category)}</span>${progressTxt}${daily && Array.isArray(h.days) ? `<span>· ${daysLabel(h.days)}</span>` : ""}</div>
    </div>
    <div class="side-btns">
      <span class="xp">+${h.xp} XP${coins}</span>
      <div style="display:flex;gap:5px">${minus}<button type="button" class="mini-btn danger" data-act="del-habit" data-id="${safe(h.id)}" aria-label="Eliminar ${safe(h.name)}">×</button></div>
    </div>
  </article>`;
}

function renderMissions() {
  const ms = state.missions;
  const today = dayKey();
  $("generalSub").textContent = ms.length ? `${ms.length} ${ms.length === 1 ? "misión pendiente" : "misiones pendientes"}` : "Objetivos puntuales; no se reinician a diario";
  $("missions").innerHTML = ms.length
    ? ms.map((m) => {
        const left = daysBetween(today, m.due);
        const dueTxt = left < 0 ? `<span class="overdue">Vencida</span>` : left === 0 ? `<span class="due-soon">Vence hoy</span>` : left <= 2 ? `<span class="due-soon">Faltan ${left} días</span>` : `<span>Hasta ${fmtDate(m.due, { day: "numeric", month: "short" })}</span>`;
        const notStarted = m.start && today < m.start;
        const pact = m.pact && !m.pact.resolved ? `<span class="tag gold">Pacto · ${m.pact.amount} 🪙</span>` : m.pact?.result === "completed" ? '<span class="tag ok">Pacto cumplido</span>' : m.pact?.result === "failed" ? '<span class="tag bad">Pacto fallido</span>' : "";
        const cancel = m.pact && !m.pact.resolved && notStarted ? `<button type="button" class="ghost sm" data-act="cancel-pact" data-id="${safe(m.id)}">Cancelar pacto</button>` : "";
        return `<article class="task" data-mid="${safe(m.id)}" style="--cat:${m.type === "challenge" ? "var(--gold)" : "var(--accent)"}">
          <button type="button" class="check" data-act="mission" data-id="${safe(m.id)}" aria-label="Completar ${safe(m.name)}"><span class="lbl">✓</span></button>
          <div class="taskmain">
            <div class="title">${safe(m.name)}</div>
            <div class="meta"><span class="tag">${m.type === "challenge" ? "⚔️ Desafío" : "Misión"}</span>${pact}${notStarted ? `<span>Empieza ${fmtDate(m.start, { day: "numeric", month: "short" })}</span>` : dueTxt}</div>
            ${cancel ? `<div style="margin-top:8px">${cancel}</div>` : ""}
          </div>
          <div class="side-btns"><span class="xp">+${m.xp} XP${m.type === "challenge" ? " · 🪙" : ""}</span><button type="button" class="mini-btn danger" data-act="del-mission" data-id="${safe(m.id)}" aria-label="Eliminar ${safe(m.name)}">×</button></div>
        </article>`;
      }).join("")
    : '<div class="empty"><b>🗺️</b>No tienes misiones pendientes.<br>Pulsa ＋ y gana XP con un objetivo puntual.</div>';
  const done = state.missionArchive.slice(0, 10);
  $("missionsDone").innerHTML = done.length
    ? `<h3 class="list-title">Completadas recientemente</h3>` + done.map((a) => `<article class="task done" style="--cat:var(--ok)"><div class="check" aria-hidden="true"><span class="lbl">✓</span></div><div class="taskmain"><div class="title">${safe(a.mission.name)}</div><div class="meta"><span>Completada ${fmtDate(a.day, { day: "numeric", month: "short" })}</span><span>+${a.xp} XP</span></div></div><button type="button" class="ghost sm" data-act="uncomplete-mission" data-id="${safe(a.mission.id)}">Desmarcar</button></article>`).join("")
    : "";
}

function avatarHtml() {
  const p = state.profile;
  return p.image ? `<img src="${p.image}" alt="">` : safe(p.avatar || "🌱");
}
function applyFrame(el) {
  const fr = AVATAR_FRAMES.find((x) => x.name === state.equippedFrame);
  AVATAR_FRAMES.forEach((f) => el.classList.remove(f.style));
  if (fr) el.classList.add(fr.style);
}
function bannerStyle(id) {
  const bn = PROFILE_COSMETICS.find((c) => c.id === id);
  return bn ? `url("${cosmeticUrl(bn)}")` : "";
}

function renderHero() {
  const lv = levelOf(state.totalXp);
  const rank = activeRank();
  const within = lv >= MAX_LEVEL ? 100 : state.totalXp % XP_PER_LEVEL;
  $("profileBanner").style.backgroundImage = bannerStyle(state.profile.banner);
  const av = $("openProfile");
  av.innerHTML = avatarHtml();
  applyFrame(av);
  $("heroName").textContent = state.profile.name || "Aventurero";
  $("levelName").textContent = `Nivel ${lv} · Rango ${rank.rank} · ${rank.name}`;
  $("levelFill").style.width = within + "%";
  $("levelXp").textContent = `${state.totalXp} XP total`;
  $("nextLevel").textContent = lv >= MAX_LEVEL ? "Nivel máximo" : `${within} / ${XP_PER_LEVEL} XP`;
  $("equippedTitles").innerHTML = state.equippedTitles.map((t) => `<span class="title-chip">🏷️ ${safe(t)}</span>`).join("") || '<span class="sub">Sin títulos equipados</span>';
  const ps = state.petSystem;
  $("tilePets").textContent = `${ps.pets.length} 🐾 · ${ps.eggs.length} 🥚`;
  const invCount = state.inventory.filter((u) => !u.redeemedAt).length;
  $("tileInv").textContent = `${invCount} ${invCount === 1 ? "artículo" : "artículos"}`;

  // mascota destacada: la compañera; si no hay, el huevo que se incuba
  const egg = ps.eggs.find((e) => ps.activeEggIds.includes(e.id));
  const pet = companion() || ps.pets[ps.pets.length - 1];
  const stageBtn = $("petStageBtn");
  if (pet) {
    const fr = petFrame(pet), sp = speciesOf(pet);
    stageBtn.innerHTML = spriteHtml(pet, 96, false);
    $("petShowcaseName").textContent = `${sp.name} · ${fr.stageName} ${fr.col + 1}/8`;
    $("petShowcaseText").textContent = fr.next ? `Compañera: ${sp.powerText}. Día ${pet.growth || 0} de ${fr.next} para la siguiente etapa.` : `Compañera: ${sp.powerText}. ¡Forma final alcanzada!`;
    $("petShowcaseFill").style.width = (fr.next ? ((pet.growth - fr.lo) / (fr.hi - fr.lo)) * 100 : 100) + "%";
  } else if (egg) {
    const fr = eggFrame(egg);
    stageBtn.innerHTML = spriteHtml(egg, 96, true);
    $("petShowcaseName").textContent = `Huevo de ${speciesOf(egg).name} · ${fr.stageName}`;
    $("petShowcaseText").textContent = `Incubación ${egg.progress}/${eggGoal(egg)}. Cumple tu meta diaria para que avance.`;
    $("petShowcaseFill").style.width = (egg.progress / eggGoal(egg)) * 100 + "%";
  } else {
    stageBtn.innerHTML = '<span class="pet-empty">🥚</span>';
    $("petShowcaseName").textContent = "Incubadora vacía";
    $("petShowcaseText").textContent = "Elige un huevo en Mascotas para incubarlo.";
    $("petShowcaseFill").style.width = "0%";
  }

  const earned = ACHIEVEMENTS.map((a) => ({ ...a, ok: a.check(state) }));
  const show = [...earned.filter((a) => a.ok), ...earned.filter((a) => !a.ok)].slice(0, 4);
  $("badgePreview").innerHTML = show.map((a) => `<div class="badge ${a.ok ? "" : "locked"}"><i>${a.icon}</i>${safe(a.name)}</div>`).join("");
}

function setSegment(groupId, attr, value) {
  const g = $(groupId);
  if (!g) return;
  const btns = $$(`[data-${attr.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase())}]`, g);
  btns.forEach((b) => { const on = Object.values(b.dataset)[0] === value; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
  positionPills(g);
}

/* Coloca la píldora deslizante bajo el botón activo de cada control segmentado. */
function positionPills(root = document) {
  requestAnimationFrame(() => {
    const groups = root.classList?.contains("segmented") ? [root] : $$(".segmented", root);
    groups.forEach((g) => {
      const active = g.querySelector("button.on"), pill = g.querySelector(".seg-pill");
      if (!active || !pill || !active.offsetWidth) return;
      pill.style.width = active.offsetWidth + "px";
      pill.style.transform = `translateX(${active.offsetLeft - 4}px)`;
    });
  });
}

/* ---------------------------------------------------------
   12. Diario
   --------------------------------------------------------- */
function selectedEntry() {
  return state.diary[state.diarySelected] || { events: [], note: "" };
}

function renderDiary() {
  const cur = fromKey(state.diaryCursor);
  const y = cur.getFullYear(), m = cur.getMonth();
  const first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate(), offset = (first.getDay() + 6) % 7;
  const today = dayKey();
  $("diaryMonth").textContent = cap(cur.toLocaleDateString("es", { month: "long", year: "numeric" }));
  const cells = Array(offset).fill('<div class="diary-day empty-day"></div>');
  for (let n = 1; n <= days; n++) {
    const key = dayKey(new Date(y, m, n));
    const e = state.diary[key];
    const has = !!(e && ((e.events && e.events.length) || e.note));
    const h = state.history[key];
    const cls = [key === state.diarySelected ? "selected" : "", has ? "has-events" : "", h === true ? "goal" : h === "protected" ? "prot" : "", key === today ? "today" : ""].join(" ");
    cells.push(`<button type="button" class="diary-day ${cls}" data-diary-day="${key}">${n}</button>`);
  }
  $("diaryCalendar").innerHTML = cells.join("");

  const key = state.diarySelected;
  const entry = selectedEntry();
  const events = entry.events || [];
  const xp = events.reduce((a, e) => a + (Number(e.xp) || 0), 0);
  const won = events.reduce((a, e) => a + Math.max(0, Number(e.coins) || 0), 0);
  const spent = events.reduce((a, e) => a + Math.max(0, -(Number(e.coins) || 0)), 0);
  const completed = Math.max(0, events.filter((e) => ["habit-complete", "mission-complete", "periodic-complete"].includes(e.kind)).length
    - events.filter((e) => ["habit-uncheck", "mission-uncheck", "periodic-uncheck"].includes(e.kind)).length);
  $("diarySelectedLabel").textContent = fmtDate(key, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  $("diaryStats").innerHTML = `<div class="mini-stat"><b>${xp} XP</b>XP neta</div><div class="mini-stat"><b>${completed}</b>completados</div><div class="mini-stat"><b>+${won} 🪙</b>ganadas</div><div class="mini-stat"><b>−${spent} 🪙</b>gastadas</div>`;

  let pending = entry.incomplete;
  if (!entry.closed && key === state.date) {
    pending = dailyHabits().filter((h) => !h.done).map((h) => ({ type: "hábito", name: h.name }))
      .concat(state.missions.map((mm) => ({ type: mm.type === "challenge" ? "desafío" : "misión", name: mm.name, due: mm.due })));
  }
  const pendingHtml = pending && pending.length
    ? `<div class="diary-event"><time>⏳</time><span><b>Pendiente${entry.closed ? " al cierre" : ""}:</b> ${pending.map((x) => `${safe(x.name)}${x.due ? ` (hasta ${safe(x.due)})` : ""}`).join(" · ")}</span></div>`
    : entry.closed ? '<div class="diary-event"><time>✓</time><span>No quedaron hábitos pendientes al cierre.</span></div>' : "";
  const evHtml = events.length
    ? events.slice().reverse().map((e) => `<div class="diary-event"><time>${new Date(e.at).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })}</time><span>${safe(e.text)}</span></div>`).join("")
    : '<div class="diary-event"><time>—</time><span>Sin eventos registrados este día.</span></div>';
  $("diaryEvents").innerHTML = pendingHtml + evHtml;
  if (document.activeElement !== $("diaryNote")) $("diaryNote").value = entry.note || "";
}

/* ---------------------------------------------------------
   13. Tienda, colección, inventario, mascotas
   --------------------------------------------------------- */
function shopCard({ title, price, tags = "", desc = "", action = "", locked = false }) {
  return `<article class="task shop-card ${locked ? "locked-card" : ""}"><div class="taskmain"><div class="title"><span>${title}</span>${price != null ? `<span class="price">${price} 🪙</span>` : ""}</div>${tags ? `<div class="meta">${tags}</div>` : ""}${desc ? `<div class="sub" style="margin-top:6px">${desc}</div>` : ""}${action ? `<div style="margin-top:10px">${action}</div>` : ""}</div></article>`;
}

function renderShop() {
  $("shopCoins").textContent = state.coins;
  setSegment("shopTabs", "shopTab", state.shopTab);
  const box = $("shopContent");
  const lv = levelOf(state.totalXp);
  if (state.shopTab === "titles") {
    const ranges = RANGE_TITLES.map((t) => {
      const owned = state.purchasedTitles.includes(t.name);
      const ok = state.totalXp >= t.xp && lv >= t.level && (!t.check || t.check(state));
      return shopCard({
        title: `Rango ${t.rank} · ${safe(t.name)}`, price: t.price, locked: !ok && !owned,
        tags: `<span class="tag ${owned ? "ok" : ok ? "gold" : ""}">${owned ? "Poseído" : ok ? "Disponible" : "🔒 Requisitos pendientes"}</span><span>${t.xp} XP · nivel ${t.level}</span>`,
        desc: safe(t.description) + (t.extra ? `<br>${safe(t.extra)}` : ""),
        action: owned ? "" : `<button type="button" class="btn sm" data-act="buy-title" data-name="${safe(t.name)}">${t.price === 0 ? "Reclamar gratis" : "Comprar"}</button>`,
      });
    }).join("");
    const specials = SPECIAL_TITLES.map((t) => {
      const owned = state.purchasedTitles.includes(t.name);
      const ok = !!state.qualifiedTitles[t.name];
      return shopCard({
        title: safe(t.name), price: t.price, locked: !ok && !owned,
        tags: `<span class="tag ${owned ? "ok" : ok ? "gold" : ""}">${owned ? "Poseído" : ok ? "Disponible" : "🔒 Pendiente"}</span><span>${safe(t.req)}</span>`,
        action: owned ? "" : `<button type="button" class="btn sm" data-act="buy-title" data-name="${safe(t.name)}">Comprar</button>`,
      });
    }).join("");
    box.innerHTML = `<h3>Títulos de rango</h3>${ranges}<h3>Títulos especiales</h3>${specials}`;
  } else if (state.shopTab === "frames") {
    box.innerHTML = "<h3>Marcos de avatar</h3>" + AVATAR_FRAMES.map((f) => {
      const owned = state.purchasedFrames.includes(f.name);
      const ok = f.check(state);
      return shopCard({
        title: owned || ok ? safe(f.name) : "Marco secreto", price: f.price, locked: !ok && !owned,
        tags: `<span class="tag ${owned ? "ok" : ok ? "gold" : ""}">${owned ? "En colección" : ok ? "Revelado" : "🔒 Secreto"}</span>`,
        desc: owned || ok ? safe(f.req) : `Pista: ${safe(f.hint)}`,
        action: owned ? "" : ok ? `<button type="button" class="btn sm" data-act="buy-frame" data-name="${safe(f.name)}">Comprar</button>` : "",
      });
    }).join("");
  } else if (state.shopTab === "upgrades") {
    const wk = periodKey("week");
    const boughtWeek = state.recoveryPurchases.filter((x) => x.week === wk).length;
    const unused = state.inventory.filter((u) => u.itemId === "streak-recovery" && !u.redeemedAt).length;
    box.innerHTML = "<h3>Mejoras permanentes</h3>" +
      shopCard({ title: "Tercer espacio para títulos", price: 60, tags: `<span class="tag ${state.extraTitleSlot ? "ok" : ""}">${state.extraTitleSlot ? "Desbloqueado" : "Compra única"}</span>`, action: state.extraTitleSlot ? "" : '<button type="button" class="btn sm" data-act="buy-slot">Comprar</button>' }) +
      shopCard({ title: "Segunda plaza de incubación", price: 60, tags: `<span class="tag ${state.petSystem.incubatorSlots > 1 ? "ok" : ""}">${state.petSystem.incubatorSlots > 1 ? "Desbloqueado" : "Incuba 2 huevos a la vez"}</span>`, action: state.petSystem.incubatorSlots > 1 ? "" : '<button type="button" class="btn sm" data-act="buy-incubator">Comprar</button>' }) +
      "<h3>Huevos</h3>" +
      shopCard({ title: "🥚 Huevo de Brotín (común)", price: EGG_SHOP_PRICE, tags: `<span>${state.eggPurchases[wk] ? "Ya compraste uno esta semana" : "1 por semana"}</span>`, desc: "Se incuba en 20 días con meta cumplida. Los huevos de las demás mascotas solo se ganan con constancia.", action: `<button type="button" class="btn sm" data-act="buy-egg" ${state.eggPurchases[wk] ? "disabled" : ""}>Comprar</button>` }) +
      "<h3>Objetos de apoyo</h3>" +
      shopCard({ title: "🛡️ Recuperación de racha", price: 7, tags: `<span>En inventario: ${unused}/2</span><span>Esta semana: ${boughtWeek}/2</span>`, desc: "Si al cerrar el día no cumples tu meta, se consume sola y protege tu racha.", action: `<button type="button" class="btn sm" data-act="buy-recovery" ${unused >= 2 || boughtWeek >= 2 ? "disabled" : ""}>Comprar</button>` }) +
      shopCard({ title: "✏️ Cambio de nombre público", price: 25, tags: `<span class="tag ${state.profile.nameChangeVoucher ? "ok" : ""}">${state.profile.nameChangeVoucher ? "Guardado" : "Un cambio extra"}</span>`, action: state.profile.nameChangeVoucher ? "" : '<button type="button" class="btn sm" data-act="buy-name-change">Comprar</button>' });
  } else {
    const items = state.shopItems.filter((i) => !i.deleted);
    box.innerHTML = `<h3>Tus recompensas</h3><p class="sub">Crea premios para ti (ej. «una hora de juego») y cómpralos con lo que ganes.</p><button type="button" class="btn" style="width:100%;margin:6px 0 10px" data-act="new-item">＋ Crear artículo</button>` +
      (items.length ? items.map((i) => {
        const left = i.limit === null || i.limit === undefined ? null : Math.max(0, i.limit - i.purchasedCount);
        return shopCard({
          title: safe(i.name), price: i.price,
          tags: `<span>${left === null ? "Ilimitado" : `${left} disponibles`}</span>`,
          desc: safe(i.description || ""),
          action: `<div style="display:flex;gap:8px"><button type="button" class="btn sm" data-act="buy-item" data-id="${safe(i.id)}" ${left === 0 ? "disabled" : ""}>Comprar</button><button type="button" class="ghost sm" data-act="del-item" data-id="${safe(i.id)}">Retirar</button></div>`,
        });
      }).join("") : '<div class="empty"><b>🎁</b>Aún no has creado artículos.</div>');
  }
}

function spend(price, what) {
  if (state.coins < price) {
    alertDialog("Monedas insuficientes", `Te faltan ${price - state.coins} monedas para ${what}. Tienes ${state.coins}.`);
    return false;
  }
  state.coins -= price;
  FX.feedback("coin");
  return true;
}

function buyTitle(name) {
  const t = [...RANGE_TITLES, ...SPECIAL_TITLES].find((x) => x.name === name);
  if (!t || state.purchasedTitles.includes(t.name)) return;
  SPECIAL_TITLES.forEach((s) => { if (s.check(state)) state.qualifiedTitles[s.name] = true; });
  const ok = t.rank ? state.totalXp >= t.xp && levelOf(state.totalXp) >= t.level && (!t.check || t.check(state)) : !!state.qualifiedTitles[t.name];
  if (!ok) { alertDialog("Aún no disponible", t.rank ? `Necesitas ${t.xp} XP y nivel ${t.level}.${t.extra ? " " + t.extra : ""}` : `Requisito: ${t.req}.`); return; }
  if (!spend(t.price, `comprar ${t.name}`)) return;
  state.purchasedTitles.push(t.name);
  logEvent(`Compraste el título: ${t.name}`, "purchase", 0, -t.price);
  const slots = state.extraTitleSlot ? 3 : 2;
  if (state.equippedTitles.length < slots) state.equippedTitles.push(t.name);
  save(); render(); renderShop();
  toast(`Título obtenido: ${t.name}`, "🏷️");
}

function buyFrame(name) {
  const f = AVATAR_FRAMES.find((x) => x.name === name);
  if (!f || state.purchasedFrames.includes(f.name) || !f.check(state)) return;
  if (!spend(f.price, `comprar ${f.name}`)) return;
  state.purchasedFrames.push(f.name);
  state.equippedFrame = f.name;
  logEvent(`Compraste el marco: ${f.name}`, "purchase", 0, -f.price);
  save(); render(); renderShop();
  toast(`Marco equipado: ${f.name}`, "🖼️");
}

function renderCollection() {
  setSegment("collectionTabs", "collectionTab", state.collectionTab);
  const box = $("collectionContent");
  if (state.collectionTab === "frames") {
    box.innerHTML = state.purchasedFrames.length
      ? state.purchasedFrames.map((n) => {
          const on = state.equippedFrame === n;
          return shopCard({ title: safe(n), tags: `<span class="tag ${on ? "ok" : ""}">${on ? "Equipado" : "En colección"}</span>`, action: on ? '<button type="button" class="ghost sm" data-act="frame-off">Quitar</button>' : `<button type="button" class="btn sm" data-act="frame-on" data-name="${safe(n)}">Equipar</button>` });
        }).join("")
      : '<div class="empty"><b>🖼️</b>Todavía no tienes marcos. Se revelan en la Tienda al cumplir sus condiciones.</div>';
  } else if (state.collectionTab === "achievements") {
    box.innerHTML = `<div class="badge-row" style="grid-template-columns:repeat(4,1fr);row-gap:14px;margin-top:6px">${ACHIEVEMENTS.map((a) => `<div class="badge ${a.check(state) ? "" : "locked"}" title="${safe(a.req)}"><i>${a.icon}</i>${safe(a.name)}</div>`).join("")}</div>` +
      `<h3>Por categoría</h3>` + CATEGORIES.map((cat) => {
        const n = state.catCount[cat] || 0, tier = state.catTiers[cat] ?? -1;
        const next = CAT_TIERS[tier + 1];
        const prev = tier >= 0 ? CAT_TIERS[tier].n : 0;
        const pct = next ? ((n - prev) / (next.n - prev)) * 100 : 100;
        return `<article class="task cat-ach"><div class="cat-ico">${CAT_ICONS[cat]}</div><div class="taskmain"><div class="title"><span>${cat}</span><span class="medals">${CAT_TIERS.map((t, i) => `<i class="${i <= tier ? "on" : ""}" title="${t.name}">${t.icon}</i>`).join("")}</span></div><div class="meta"><span>${n} completados</span><span>${next ? `Siguiente: ${next.name} a los ${next.n} · ${next.reward}` : "¡Oro conseguido!"}</span></div><div class="bar"><div class="fill" style="width:${Math.min(100, pct)}%"></div></div></div></article>`;
      }).join("") +
      `<div class="list" style="margin-top:14px">${ACHIEVEMENTS.map((a) => `<div class="diary-event"><time>${a.check(state) ? "✓" : "·"}</time><span><b>${safe(a.name)}</b> — ${safe(a.req)}</span></div>`).join("")}</div>`;
  } else {
    const slots = state.extraTitleSlot ? 3 : 2;
    const owned = [...new Set(state.purchasedTitles)];
    box.innerHTML = `<p class="sub">Equipados ${state.equippedTitles.length}/${slots}. Cambiarlos es gratis.</p>` +
      owned.map((t) => {
        const on = state.equippedTitles.includes(t);
        return shopCard({ title: `🏷️ ${safe(t)}`, tags: `<span class="tag ${on ? "ok" : ""}">${on ? "Equipado" : "Poseído"}</span>`, action: on ? `<button type="button" class="ghost sm" data-act="title-off" data-name="${safe(t)}">Quitar</button>` : `<button type="button" class="btn sm" data-act="title-on" data-name="${safe(t)}">Equipar</button>` });
      }).join("") + '<p class="sub">Consigue más títulos en Tienda → Títulos.</p>';
  }
}

function renderInventory() {
  const groups = {};
  state.inventory.forEach((u) => { (groups[u.itemId] = groups[u.itemId] || { name: u.name, price: u.price, units: [] }).units.push(u); });
  const rows = Object.values(groups);
  $("inventoryContent").innerHTML = rows.length
    ? rows.map((g) => {
        const avail = g.units.filter((u) => !u.redeemedAt);
        const isRecovery = g.units[0]?.itemId === "streak-recovery";
        return shopCard({
          title: `${isRecovery ? "🛡️ " : "🎁 "}${safe(g.name)} × ${avail.length}`,
          tags: `<span>${g.units.length} comprados · ${g.units.length - avail.length} usados</span>`,
          desc: isRecovery ? "Se usa automáticamente al fallar la meta diaria." : "",
          action: !isRecovery && avail.length ? `<button type="button" class="btn sm" data-act="redeem" data-id="${safe(avail[0].id)}">Canjear uno</button>` : "",
        });
      }).join("")
    : '<div class="empty"><b>🎒</b>Tu inventario está vacío. Compra recompensas en la Tienda.</div>';
}

function renderPets() {
  const ps = state.petSystem;
  setSegment("petTabs", "petTab", ps.tab);
  const box = $("petsContent");
  if (ps.tab === "pets") {
    const sorted = ps.pets.slice().sort((a, b) => RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity));
    box.innerHTML = sorted.length
      ? '<p class="sub">Tu compañera te da su poder. Cada mascota crece 1 día por cada día con tu meta cumplida.</p>' + sorted.map((d) => {
          const fr = petFrame(d), sp = speciesOf(d), on = d.id === ps.companionId;
          const pct = fr.next ? ((d.growth - fr.lo) / (fr.hi - fr.lo)) * 100 : 100;
          return `<article class="task pet-card ${on ? "companion" : ""}">${spriteHtml(d, 84, false)}<div class="taskmain"><div class="title">${safe(sp.name)}</div><div class="meta">${rarityTag(d)}<span class="tag">${fr.stageName} ${fr.col + 1}/8</span>${on ? '<span class="tag gold">⭐ Compañera</span>' : ""}</div><div class="bar"><div class="fill" style="width:${pct}%"></div></div><div class="sub" style="margin-top:4px">${fr.next ? `Día ${d.growth || 0} de ${fr.next} para la siguiente etapa` : "Forma final alcanzada"} · ${safe(sp.powerText)}</div>${on ? "" : `<div style="margin-top:10px"><button type="button" class="btn sm" data-act="companion" data-id="${safe(d.id)}">Elegir como compañera</button></div>`}</div></article>`;
        }).join("")
      : '<div class="empty"><b>🐾</b>Aún no ha eclosionado ninguna mascota. ¡Sigue incubando!</div>';
    return;
  }
  const list = ps.tab === "eggs" ? ps.eggs : ps.eggs.filter((e) => ps.activeEggIds.includes(e.id));
  const sorted = list.slice().sort((a, b) => RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity));
  box.innerHTML = `<p class="sub">${ps.activeEggIds.length}/${ps.incubatorSlots} plazas de incubación en uso · +1 punto por día con meta cumplida.</p>` +
    (ps.tab === "eggs" ? `<details class="rarity-help"><summary>¿Qué mascota sale de cada huevo?</summary><p>${RARITY_ORDER.map((r) => { const sp = SPECIES[SPECIES_BY_RARITY[r]]; return `<b>${RARITY[r].name}</b> → ${sp.icon} ${sp.name} (${RARITY[r].days} días): ${sp.powerText}`; }).join("<br>")}<br><br>Cómo se consiguen: común en la Tienda o el cofre semanal · raro con racha de 7 días, cofre o duelos · épico con racha de 14 o logros de plata · legendario con racha de 30 o logros de oro · mítico con racha de 100 o todos los logros.</p></details>` : "") +
    (sorted.length
      ? sorted.map((e) => {
          const fr = eggFrame(e), on = ps.activeEggIds.includes(e.id);
          return `<article class="task">${spriteHtml(e, 76, true)}<div class="taskmain"><div class="title">Huevo de ${safe(speciesOf(e).name)}</div><div class="meta">${rarityTag(e)}<span class="tag ${on ? "gold" : ""}">${on ? "🔥 Incubando" : "Guardado"}</span><span>${fr.stageName} · ${e.progress}/${eggGoal(e)}</span></div><div class="bar"><div class="fill" style="width:${(e.progress / eggGoal(e)) * 100}%"></div></div>${ps.tab === "eggs" ? `<div style="margin-top:10px"><button type="button" class="${on ? "ghost" : "btn"} sm" data-act="incubate" data-id="${safe(e.id)}">${on ? "Retirar" : "Incubar"}</button></div>` : ""}</div></article>`;
        }).join("")
      : '<div class="empty"><b>🥚</b>No hay huevos aquí.</div>');
}

function renderCosmetics() {
  setSegment("cosmeticTabs", "cosmeticTab", ui.cosmeticTab);
  const type = ui.cosmeticTab;
  const owned = state.profile.cosmeticsOwned;
  const equipped = type === "background" ? state.profile.background : state.profile.banner;
  const freeAvail = !owned.some((id) => PROFILE_COSMETICS.find((x) => x.id === id)?.type === type);
  const box = $("cosmeticsContent");
  box.classList.toggle("banners", type === "banner");
  const preview = ui.previewBg ?? state.profile.background;
  let html = "";
  if (type === "background") {
    const on = !state.profile.background;
    html += `<button type="button" class="cosmetic ${on ? "equipped" : ""} ${preview === "" && ui.previewBg !== null ? "previewing" : ""}" data-act="preview-bg" data-id=""><div class="cosmetic-none"><i>🔥</i><b>Brasas de Ritual</b></div><div class="cos-info"><b>Brasas de Ritual</b><span>${on ? "Equipado" : "Gratis"}</span>${on ? "" : '<span class="btn sm cos-action" data-act="equip-cos" data-id="">Equipar</span>'}</div></button>`;
  }
  html += PROFILE_COSMETICS.filter((c) => c.type === type).map((c) => {
    const own = owned.includes(c.id), on = equipped === c.id;
    const price = freeAvail ? 0 : c.price;
    const state_ = on ? "Equipado" : own ? "En colección" : price === 0 ? "🎁 Gratis" : `${c.price} 🪙`;
    const act = on ? "" : own ? `<span class="btn sm cos-action" data-act="equip-cos" data-id="${c.id}">Equipar</span>` : `<span class="btn sm cos-action" data-act="buy-cos" data-id="${c.id}">${price === 0 ? "Elegir gratis" : "Comprar"}</span>`;
    return `<button type="button" class="cosmetic ${type} ${on ? "equipped" : ""} ${type === "background" && ui.previewBg === c.id ? "previewing" : ""}" data-act="${type === "background" ? "preview-bg" : "preview-bn"}" data-id="${c.id}"><img src="${cosmeticUrl(c)}" alt="" loading="lazy"><div class="cos-info"><div><b>${safe(c.name)}</b><span>${state_}</span></div>${act}</div></button>`;
  }).join("");
  box.innerHTML = html;
}

function renderProfileSheet() {
  const p = state.profile;
  const lv = levelOf(state.totalXp);
  const rank = activeRank();
  $("profileSheetBanner").style.backgroundImage = bannerStyle(p.banner);
  const av = $("profileAvatar");
  av.innerHTML = avatarHtml();
  applyFrame(av);
  $("profileDisplayName").textContent = p.name || "Aventurero";
  $("profileRank").textContent = `Nivel ${lv} · Rango ${rank.rank} · ${rank.name}`;
  $("profileFramePreview").textContent = state.equippedFrame ? `Marco: ${state.equippedFrame}` : "";
  $("profileDescription").textContent = p.description || "Sin descripción todavía.";
  $("profileStats").innerHTML = [
    [`${state.totalXp} XP`, "experiencia"], [`${state.coins} 🪙`, "monedas"], [`${state.streak} 🔥`, `racha (mejor: ${state.bestStreak || state.streak})`],
    [state.totalDone, "completados"], [state.daysAtGoal, "días con meta"], [state.equippedTitles.join(" · ") || "—", "títulos"],
  ].map(([b, t]) => `<div class="mini-stat"><b>${safe(b)}</b>${safe(t)}</div>`).join("") +
    (p.birthday ? `<div class="mini-stat"><b>🎂 ${safe(p.birthday.split("-").reverse().join("/"))}</b>cumpleaños</div>` : "");
}

/* ---------------------------------------------------------
   14. Editar ficha y recorte de imagen
   --------------------------------------------------------- */
const profileCropState = { image: null, objectUrl: null };

function drawCrop(ctx, size) {
  const img = profileCropState.image;
  if (!img) return;
  const zoom = Number($("profileZoom").value) || 1;
  const panX = Number($("profilePanX").value) || 0;
  const panY = Number($("profilePanY").value) || 0;
  const s = Math.max(size / img.naturalWidth, size / img.naturalHeight) * zoom;
  const w = img.naturalWidth * s, h = img.naturalHeight * s;
  const x = (size - w) / 2 - (panX / 100) * ((w - size) / 2);
  const y = (size - h) / 2 - (panY / 100) * ((h - size) / 2);
  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(img, x, y, w, h);
}
function updateCropPreview() {
  const c = $("profileCropCanvas");
  drawCrop(c.getContext("2d"), c.width);
}
function cropProfileImage() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  drawCrop(c.getContext("2d"), 256);
  return c.toDataURL("image/jpeg", 0.85);
}

function fillBirthdayDays() {
  const m = $("profileBirthdayMonth").value;
  const max = m ? new Date(2000, Number(m), 0).getDate() : 31;
  const sel = $("profileBirthdayDay"), cur = sel.value;
  sel.innerHTML = '<option value="">Día</option>' + Array.from({ length: max }, (_, i) => { const v = String(i + 1).padStart(2, "0"); return `<option value="${v}">${i + 1}</option>`; }).join("");
  if (cur && Number(cur) <= max) sel.value = cur;
}

async function openProfileEdit() {
  const p = state.profile;
  $("profileNameInput").value = p.name || "Aventurero";
  setPills("avatarPicker", "profileAvatarSelect", p.avatar || "🌱");
  $("profileDescriptionInput").value = p.description || "";
  $$("[data-visibility]").forEach((x) => (x.value = p.visibility[x.dataset.visibility] || "private"));
  $("profileBirthdayMonth").value = p.birthday ? p.birthday.slice(0, 2) : "";
  fillBirthdayDays();
  $("profileBirthdayDay").value = p.birthday ? p.birthday.slice(3, 5) : "";
  $("profileBirthdayPrivacy").value = p.birthdayPrivacy || "private";
  $("profileCropWrap").hidden = true;
  $("profileImageInput").value = "";
  $("profileSaveStatus").textContent = "";
  profileCropState.image = null;
  ui.clearImage = false;
  openSheet("profileEditDialog");
  if (ritualUser && ritualSupabase) {
    const q = await ritualSupabase.from("ritual_profiles").select("username,username_free_change_used").eq("user_id", ritualUser.id).maybeSingle();
    if (q.data?.username) $("profileNameInput").value = q.data.username.replace(/_/g, " ");
    $("usernameChangeHint").textContent = q.data?.username_free_change_used
      ? "Ya usaste el cambio gratis de nombre público. Para otro, compra la mejora en la Tienda."
      : "3–20 caracteres. Puedes cambiar tu nombre público gratis una vez.";
  }
}

async function saveProfileForm(e) {
  e?.preventDefault();
  const btn = $("saveProfileButton"), status = $("profileSaveStatus");
  const p = state.profile;
  const name = $("profileNameInput").value.trim() || "Aventurero";
  const bm = $("profileBirthdayMonth").value, bd = $("profileBirthdayDay").value;
  if ($("profileImageInput").files[0] && !profileCropState.image) { alertDialog("Imagen aún no lista", "Espera a que aparezca la vista previa."); return; }
  btn.disabled = true;
  status.textContent = "Guardando…";
  const draft = {
    name, avatar: $("profileAvatarSelect").value, description: $("profileDescriptionInput").value.trim(),
    birthday: bm && bd ? `${bm}-${bd}` : "", birthdayPrivacy: $("profileBirthdayPrivacy").value,
    visibility: Object.fromEntries($$("[data-visibility]").map((x) => [x.dataset.visibility, x.value])),
  };
  if (ui.clearImage) draft.image = "";
  if (profileCropState.image) {
    try { draft.image = cropProfileImage(); } catch (_) { btn.disabled = false; status.textContent = ""; alertDialog("Imagen no disponible", "No se pudo procesar la imagen. Prueba con otra."); return; }
  }
  if (ritualUser && ritualSupabase) {
    const err = await syncPublicName(draft);
    if (err) { btn.disabled = false; status.textContent = err; FX.feedback("error"); return; }
  }
  Object.assign(p, draft);
  save();
  syncPublicProfile();
  btn.disabled = false;
  status.textContent = "";
  closeSheet("profileEditDialog");
  render();
  if ($("profileDialog").open) renderProfileSheet();
  toast("Ficha actualizada", "📜");
  FX.feedback("complete");
}

/* Reserva o cambia el nombre público. Devuelve un mensaje de error o null. */
async function syncPublicName(draft) {
  let desired = draft.name.trim().replace(/\s+/g, "_");
  if (!/^[A-Za-z0-9_]{3,20}$/.test(desired)) return "El nombre público debe tener 3–20 caracteres: letras, números, espacio o guion bajo.";
  desired = desired.toLowerCase();
  const { data: owned, error } = await ritualSupabase.from("ritual_profiles").select("username,username_free_change_used").eq("user_id", ritualUser.id).maybeSingle();
  if (error) return "No se pudo consultar tu nombre público: " + error.message;
  const row = publicProfileRow(draft);
  if (!owned) {
    const { error: e2 } = await ritualSupabase.from("ritual_profiles").insert({ user_id: ritualUser.id, username: desired, username_free_change_used: false, ...row });
    return e2 ? "Ese nombre público no está disponible. Prueba otro. (" + e2.message + ")" : null;
  }
  if (owned.username !== desired) {
    const usedFree = !!owned.username_free_change_used;
    if (usedFree && !state.profile.nameChangeVoucher) return "Ya usaste el cambio gratis. Compra «Cambio de nombre público» en la Tienda.";
    const { error: e3 } = await ritualSupabase.from("ritual_profiles").update({ username: desired, username_free_change_used: true, ...row }).eq("user_id", ritualUser.id);
    if (e3) return "No se pudo cambiar el nombre público: " + e3.message;
    if (usedFree) state.profile.nameChangeVoucher = false;
    return null;
  }
  const { error: e4 } = await ritualSupabase.from("ritual_profiles").update(row).eq("user_id", ritualUser.id);
  return e4 ? "No se pudo guardar la ficha pública: " + e4.message : null;
}

function publicProfileRow(p = state.profile) {
  return {
    avatar: p.avatar, description: p.description, birthday: p.birthday || null, birthday_privacy: p.birthdayPrivacy || "private",
    profile_visibility: p.visibility || {}, equipped_background: state.profile.background || null, equipped_banner: state.profile.banner || null,
    level: levelOf(state.totalXp), xp: state.totalXp, coins: state.coins, streak: state.streak || 0, completed: state.totalDone || 0,
  };
}

/* ---------------------------------------------------------
   15. Ajustes y música
   --------------------------------------------------------- */
let music = { el: null, index: -1 };

function syncSettingsUi() {
  const a = state.audio;
  $("sfxEnabled").checked = a.sfx;
  $("hapticsEnabled").checked = a.haptics;
  $("reduceMotion").checked = a.reduceMotion;
  $("particlesEnabled").checked = a.particles;
  $("musicEnabled").checked = a.musicOn;
  $("shuffleMusic").checked = a.shuffle;
  $("musicVolume").value = a.music;
  setPills("musicModePills", "musicMode", a.musicMode);
  $("musicValue").textContent = a.music + "%";
  $("accountRowState").textContent = ritualUser ? ritualUser.email || "Conectada" : "Sin sesión";
  updateMusicButton();
}

function applyPrefs() {
  FX.configure({ sfx: state.audio.sfx, haptics: state.audio.haptics, reduceMotion: state.audio.reduceMotion, particles: state.audio.particles });
}

function musicStatus(t) { $("musicStatus").textContent = t; }
function updateMusicButton() {
  const playing = typeof musicPlaying === "function" ? musicPlaying() : music.el && !music.el.paused;
  $("musicToggle").textContent = playing ? "⏸ Pausar" : "▶ Reproducir";
}
function playTrack(step = 1) {
  const a = state.audio;
  if (!music.el) {
    music.el = $("ambientAudio");
    music.el.addEventListener("ended", () => playTrack(1));
    music.el.addEventListener("play", updateMusicButton);
    music.el.addEventListener("pause", updateMusicButton);
    music.el.addEventListener("error", () => musicStatus("No se pudo cargar la pista. Prueba con la siguiente."));
  }
  const n = MUSIC_TRACKS.length;
  if (a.shuffle && step > 0 && n > 1) { let i; do { i = Math.floor(Math.random() * n); } while (i === music.index); music.index = i; }
  else music.index = (music.index + step + n) % n;
  GenMusic.stop();
  music.el.src = MUSIC_TRACKS[music.index];
  music.el.volume = Math.max(0, Math.min(1, a.music / 100));
  const p = music.el.play();
  musicStatus(`Pista ${music.index + 1} de ${n}`);
  p?.catch(() => musicStatus("Toca ▶ para iniciar la música (el navegador lo pide)."));
}
let themeMusicStyle = "embers";
function onThemeMusic(style) {
  themeMusicStyle = style || "embers";
  GenMusic.setStyle(themeMusicStyle);
}
function startMusic() {
  if (!state.audio.musicOn || state.audio.music <= 0) return;
  if (state.audio.musicMode === "theme") {
    if (music.el) music.el.pause();
    GenMusic.setVolume(state.audio.music / 100);
    GenMusic.play(themeMusicStyle);
    musicStatus(`Sonando: música de «${THEMES[currentSceneId || ""].name}», compuesta en vivo.`);
    updateMusicButton();
    return;
  }
  GenMusic.stop();
  if (music.el && music.el.src && music.el.paused) { music.el.play().catch(() => {}); return; }
  if (!music.el || !music.el.src) playTrack(1);
}
function stopMusic() { if (music.el) music.el.pause(); GenMusic.stop(); updateMusicButton(); }
const musicPlaying = () => GenMusic.isPlaying() || (music.el && !music.el.paused);

/* ---------------------------------------------------------
   16. Navegación y hojas
   --------------------------------------------------------- */
function setView(v, silent) {
  if (ui.view === v) { if (!silent) window.scrollTo({ top: 0, behavior: FX.still() ? "auto" : "smooth" }); return; }
  ui.view = v;
  document.body.dataset.view = v;
  $$(".view").forEach((s) => (s.hidden = s.dataset.view !== v));
  const btns = $$(".bottom-nav button");
  const idx = btns.findIndex((b) => b.dataset.nav === v);
  btns.forEach((b, i) => b.classList.toggle("active", i === idx));
  $$(".nav-glow")[0].style.transform = `translateX(${idx * 100}%)`;
  $("fab").setAttribute("aria-label", v === "missions" ? "Nueva misión" : "Añadir hábito");
  if (v === "diary") { renderDiary(); if (ui.diaryTab === "stats") renderStats(); }
  if (v === "today") setSegment("habitTabs", "habitTab", state.habitTab);
  if (v === "hero" && typeof refreshChallenges === "function") refreshChallenges();
  window.scrollTo({ top: 0 });
  if (!silent) FX.feedback("pop");
}

function setPills(groupId, inputId, value) {
  $$("button", $(groupId)).forEach((b) => b.classList.toggle("on", b.dataset.value === value));
  $(inputId).value = value;
}

function wirePills(groupId, inputId, onChange) {
  $(groupId).addEventListener("click", (e) => {
    const b = e.target.closest("button[data-value]");
    if (!b) return;
    setPills(groupId, inputId, b.dataset.value);
    FX.feedback("tick");
    onChange?.(b.dataset.value);
  });
}

/* Hojas: cerrar con botón, tocando fuera o arrastrando hacia abajo. */
function wireSheets() {
  $$("dialog.sheet").forEach((d) => {
    d.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) { d.close(); return; }
      if (e.target === d) {
        const r = d.getBoundingClientRect();
        if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) d.close();
      }
    });
    const handle = d.querySelector(".sheet-handle");
    if (!handle) return;
    let y0 = null, dy = 0;
    const start = (y) => { y0 = y; dy = 0; d.classList.add("dragging"); };
    const move = (y) => { if (y0 === null) return; dy = Math.max(0, y - y0); d.style.transform = `translateY(${dy}px)`; };
    const end = () => {
      if (y0 === null) return;
      d.classList.remove("dragging");
      d.style.transform = "";
      if (dy > 110) d.close();
      y0 = null;
    };
    handle.addEventListener("pointerdown", (e) => { handle.setPointerCapture(e.pointerId); start(e.clientY); });
    handle.addEventListener("pointermove", (e) => move(e.clientY));
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
  });
  $("revealDialog").addEventListener("close", onRevealClosed);
  $("revealBtn").addEventListener("click", revealAction);
  $("revealObj").addEventListener("click", () => { if ($("revealDialog").dataset.stage === "closed") revealAction(); });
  // Al cerrar Escenarios se descarta la vista previa
  $("cosmeticsDialog").addEventListener("close", () => { ui.previewBg = null; render(); });
}

/* Deslizar una tarjeta de hábito hacia la izquierda para eliminarla. */
function wireSwipe() {
  let card = null, x0 = 0, y0 = 0, dx = 0, locked = null;
  const list = $("tasks");
  list.addEventListener("pointerdown", (e) => {
    const c = e.target.closest(".task[data-id]:not(.resting)");
    if (!c || e.target.closest("button")) return;
    card = c; x0 = e.clientX; y0 = e.clientY; dx = 0; locked = null;
  });
  list.addEventListener("pointermove", (e) => {
    if (!card) return;
    const mx = e.clientX - x0, my = e.clientY - y0;
    if (locked === null && (Math.abs(mx) > 8 || Math.abs(my) > 8)) locked = Math.abs(mx) > Math.abs(my) ? "x" : "y";
    if (locked !== "x") return;
    dx = Math.min(0, mx);
    card.classList.add("swiping");
    card.style.transform = `translateX(${dx}px)`;
    const hint = card.querySelector(".swipe-hint");
    if (hint) hint.style.opacity = Math.min(1, -dx / 110);
  });
  const end = () => {
    if (!card) return;
    const c = card; card = null;
    c.classList.remove("swiping");
    if (dx < -8) ui.lastSwipe = Date.now();
    if (dx < -110) { c.style.transform = "translateX(-110%)"; deleteHabit(c.dataset.id); }
    else { c.style.transform = ""; const h = c.querySelector(".swipe-hint"); if (h) h.style.opacity = 0; }
  };
  list.addEventListener("pointerup", end);
  list.addEventListener("pointercancel", end);
}

/* ---------------------------------------------------------
   17. Acciones (delegación de clics)
   --------------------------------------------------------- */
const ACTIONS = {
  bump: (b) => bumpHabit(b.dataset.id, b),
  minus: (b) => minusHabit(b.dataset.id),
  "del-habit": (b) => deleteHabit(b.dataset.id),
  mission: (b) => completeMission(b.dataset.id, b),
  "del-mission": (b) => deleteMission(b.dataset.id),
  "cancel-pact": (b) => cancelPact(b.dataset.id),
  "buy-title": (b) => buyTitle(b.dataset.name),
  "buy-frame": (b) => buyFrame(b.dataset.name),
  "buy-slot": () => {
    if (state.extraTitleSlot || !spend(60, "el tercer espacio")) return;
    state.extraTitleSlot = true; logEvent("Compraste el tercer espacio para títulos", "purchase", 0, -60);
    save(); render(); renderShop(); toast("¡Tercer espacio de títulos desbloqueado!", "🏷️");
  },
  "buy-incubator": () => {
    if (state.petSystem.incubatorSlots > 1 || !spend(60, "la segunda plaza de incubación")) return;
    state.petSystem.incubatorSlots = 2; logEvent("Compraste una plaza extra de incubación", "purchase", 0, -60);
    save(); render(); renderShop(); toast("Ahora puedes incubar dos huevos a la vez", "🥚");
  },
  "buy-recovery": () => {
    const wk = periodKey("week");
    const unused = state.inventory.filter((u) => u.itemId === "streak-recovery" && !u.redeemedAt).length;
    if (unused >= 2) return alertDialog("Inventario lleno", "Solo puedes guardar dos recuperaciones a la vez.");
    if (state.recoveryPurchases.filter((x) => x.week === wk).length >= 2) return alertDialog("Límite semanal", "Máximo dos recuperaciones por semana.");
    if (!spend(7, "una recuperación")) return;
    state.recoveryPurchases.push({ week: wk, at: new Date().toISOString() });
    state.inventory.push({ id: uid(), itemId: "streak-recovery", name: "Recuperación de racha", price: 7, purchasedAt: new Date().toISOString(), redeemedAt: null });
    logEvent("Compraste una recuperación de racha", "purchase", 0, -7);
    save(); render(); renderShop(); toast("Recuperación guardada en el Inventario", "🛡️");
  },
  "buy-name-change": () => {
    if (state.profile.nameChangeVoucher || !spend(25, "el cambio de nombre")) return;
    state.profile.nameChangeVoucher = true; logEvent("Compraste un cambio de nombre público", "purchase", 0, -25);
    save(); render(); renderShop(); toast("Cambio de nombre extra guardado", "✏️");
  },
  "buy-egg": () => {
    const wk = periodKey("week");
    if (state.eggPurchases[wk]) return alertDialog("Límite semanal", "Puedes comprar un huevo común por semana.");
    if (!spend(EGG_SHOP_PRICE, "comprar un huevo")) return;
    state.eggPurchases[wk] = true;
    logEvent("Compraste un huevo común", "purchase", 0, -EGG_SHOP_PRICE);
    giveEgg("comun", "Comprado en la Tienda");
    save(); render(); renderShop();
  },
  "uncomplete-mission": (b) => uncompleteMission(b.dataset.id),
  "edit-habit": (b) => openHabitSheet(b.dataset.id),
  "new-item": () => { $("itemForm").reset(); $("itemLimitWrap").hidden = true; openSheet("itemDialog"); },
  "buy-item": (b) => {
    const it = state.shopItems.find((i) => i.id === b.dataset.id && !i.deleted);
    if (!it) return;
    if (it.limit != null && it.purchasedCount >= it.limit) return alertDialog("Límite alcanzado", "Ya compraste todas las unidades de este artículo.");
    if (!spend(it.price, `comprar ${it.name}`)) return;
    it.purchasedCount++;
    state.inventory.push({ id: uid(), itemId: it.id, name: it.name, price: it.price, purchasedAt: new Date().toISOString(), redeemedAt: null });
    logEvent(`Compraste ${it.name}`, "purchase", 0, -it.price);
    save(); render(); renderShop(); toast(`${it.name} añadido al Inventario`, "🎒");
  },
  "del-item": (b) => {
    const it = state.shopItems.find((i) => i.id === b.dataset.id);
    if (!it) return;
    it.deleted = true; it.deletedAt = new Date().toISOString();
    logEvent(`Retiraste de la tienda: ${it.name}`, "shop-item-delete");
    save(); renderShop();
  },
  redeem: (b) => {
    const u = state.inventory.find((x) => x.id === b.dataset.id && !x.redeemedAt);
    if (!u) return;
    u.redeemedAt = new Date().toISOString();
    logEvent(`Canjeaste ${u.name}`, "redeem");
    save(); renderInventory(); render();
    FX.feedback("complete");
    const r = b.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2);
    toast(`¡Disfruta: ${u.name}!`, "🎁");
  },
  "frame-on": (b) => { state.equippedFrame = b.dataset.name; save(); renderCollection(); render(); FX.feedback("tick"); },
  "frame-off": () => { state.equippedFrame = ""; save(); renderCollection(); render(); },
  "title-on": (b) => {
    const slots = state.extraTitleSlot ? 3 : 2;
    if (state.equippedTitles.length >= slots) return alertDialog("Espacios completos", "Quita primero un título equipado.");
    state.equippedTitles.push(b.dataset.name); save(); renderCollection(); render(); FX.feedback("tick");
  },
  "title-off": (b) => { state.equippedTitles = state.equippedTitles.filter((t) => t !== b.dataset.name); save(); renderCollection(); render(); },
  companion: (b) => {
    const p = state.petSystem.pets.find((x) => x.id === b.dataset.id);
    if (!p) return;
    state.petSystem.companionId = p.id;
    save(); renderPets(); render(); FX.feedback("complete");
    toast(`${speciesOf(p).name} es tu compañera: ${speciesOf(p).powerText}`, speciesOf(p).icon);
  },
  incubate: (b) => {
    const ps = state.petSystem, id = b.dataset.id;
    if (ps.activeEggIds.includes(id)) ps.activeEggIds = ps.activeEggIds.filter((x) => x !== id);
    else if (ps.activeEggIds.length < ps.incubatorSlots) ps.activeEggIds.push(id);
    else return alertDialog("Incubadora llena", `Solo puedes incubar ${ps.incubatorSlots} huevo(s) a la vez.`);
    save(); renderPets(); render(); FX.feedback("tick");
  },
  "preview-bg": (b, e) => {
    if (e.target.closest("[data-act='equip-cos'],[data-act='buy-cos']")) return;
    ui.previewBg = b.dataset.id;
    applyTheme(ui.previewBg);
    renderCosmetics();
    FX.feedback("pop");
  },
  "preview-bn": (b, e) => {
    if (e.target.closest("[data-act='equip-cos'],[data-act='buy-cos']")) return;
    const c = PROFILE_COSMETICS.find((x) => x.id === b.dataset.id);
    $("profileBanner").style.backgroundImage = c ? `url("${cosmeticUrl(c)}")` : "";
    FX.feedback("pop");
  },
  "buy-cos": (b) => {
    const c = PROFILE_COSMETICS.find((x) => x.id === b.dataset.id);
    if (!c) return;
    const owned = state.profile.cosmeticsOwned;
    const free = !owned.some((id) => PROFILE_COSMETICS.find((x) => x.id === id)?.type === c.type);
    const price = free ? 0 : c.price;
    if (price && !spend(price, `comprar ${c.name}`)) return;
    owned.push(c.id);
    logEvent(price ? `Compraste ${c.name}` : `Elegiste tu regalo inicial: ${c.name}`, price ? "purchase" : "cosmetic-gift", 0, -price);
    equipCosmetic(c);
    toast(`${c.name} ${price ? "comprado" : "recibido"} y equipado`, "🏰");
  },
  "equip-cos": (b) => {
    const id = b.dataset.id;
    if (id === "") { state.profile.background = ""; ui.previewBg = null; save(); render(); renderCosmetics(); syncPublicProfile(); return; }
    const c = PROFILE_COSMETICS.find((x) => x.id === id);
    if (c && state.profile.cosmeticsOwned.includes(c.id)) equipCosmetic(c);
  },
  "friend-profile": (b) => openFriendProfile(b.dataset.id),
  "friend-send": (b) => sendFriendRequest(b.dataset.id),
  "friend-accept": (b) => respondRequest(b.dataset.id, true),
  "friend-decline": (b) => respondRequest(b.dataset.id, false),
  "friend-remove": (b) => removeFriend(b.dataset.id),
};

function equipCosmetic(c) {
  if (c.type === "background") { state.profile.background = c.id; ui.previewBg = null; }
  else state.profile.banner = c.id;
  save();
  render();
  renderCosmetics();
  syncPublicProfile();
  FX.feedback("complete");
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (b && !b.disabled && ACTIONS[b.dataset.act]) {
    // los botones internos de una tarjeta de escenario tienen prioridad
    const inner = e.target.closest("[data-act='equip-cos'],[data-act='buy-cos']");
    const target = inner || b;
    ACTIONS[target.dataset.act](target, e);
  }
  const rip = e.target.closest(".btn, .fab, .tile");
  if (rip) FX.ripple(e, rip);
});

/* ---------------------------------------------------------
   18. Formularios
   --------------------------------------------------------- */
function wireForms() {
  // Hábito
  wirePills("habitPeriodPills", "habitPeriod", (v) => {
    $("habitCoinsWrap").hidden = v === "daily";
    $("habitDaysWrap").hidden = v !== "daily";
    $("habitRepeatPeriodLabel").textContent = v === "daily" ? "hoy" : v === "weekly" ? "por semana" : "por mes";
    $("habitRepeatHelp").textContent = v === "daily" ? "Ej.: lavarse los dientes 3 veces al día." : "La recompensa se entrega una sola vez al alcanzar la meta del ciclo.";
  });
  wirePills("habitCategoryPills", "habitCategory");
  $("habitDays").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-day]");
    if (!b) return;
    b.classList.toggle("on");
    if (!$$("button.on", $("habitDays")).length) b.classList.add("on");
    FX.feedback("tick");
  });
  $("habitDayPresets").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-preset]");
    if (!b) return;
    setDays({ all: undefined, week: [0, 1, 2, 3, 4], weekend: [5, 6] }[b.dataset.preset]);
    FX.feedback("tick");
  });
  $("habitDelete").addEventListener("click", () => {
    const id = ui.editingHabit;
    closeSheet("addDialog");
    if (id) deleteHabit(id);
  });
  wirePills("habitPointsPills", "habitPoints", (v) => { $("customHabitPointsWrap").hidden = v !== "custom"; });
  $$(".stepper button").forEach((b) => b.addEventListener("click", () => {
    const inp = b.parentElement.querySelector("input");
    inp.value = clampInt(Number(inp.value) + Number(b.dataset.step), Number(inp.min) || 1, Number(inp.max) || 50, Number(inp.min) || 1);
    FX.feedback("tick");
  }));
  $("habitForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("habitName").value.trim();
    const period = $("habitPeriod").value;
    const xp = $("habitPoints").value === "custom" ? clampInt($("customHabitPoints").value, 1, 10000, 20) : Number($("habitPoints").value);
    if (!name) return;
    if (ui.editingHabit) {
      const h = state.habits.find((x) => x.id === ui.editingHabit);
      if (h) {
        Object.assign(h, { name, category: $("habitCategory").value, xp, targetRepeats: clampInt($("habitRepeats").value, 1, 50, 1) });
        if (!isDaily(h)) h.coins = clampInt($("habitCoins").value, 0, 10, 0);
        const days = isDaily(h) ? getDays() : undefined;
        if (days) h.days = days; else delete h.days;
        if (isDaily(h) && !h.done) h.repeatsToday = Math.min(h.repeatsToday || 0, h.targetRepeats - 1);
        logEvent(`Editaste: ${name}`, "edit");
        save(); closeSheet("addDialog"); render();
        toast("Cambios guardados", "✏️");
      }
      return;
    }
    const days = period === "daily" ? getDays() : undefined;
    const h = {
      id: uid(), name, category: $("habitCategory").value, period, xp, ...(days ? { days } : {}),
      coins: period === "daily" ? 0 : clampInt($("habitCoins").value, 0, 10, 0),
      targetRepeats: clampInt($("habitRepeats").value, 1, 50, 1), repeatsToday: 0, done: false, cycles: {},
    };
    if (period !== "daily") h.currentPeriod = periodKey(cycleType(h));
    state.habits.push(h);
    state.habitTab = period;
    logEvent(`Añadiste ${period === "daily" ? "el hábito diario" : period === "weekly" ? "la misión semanal" : "la misión mensual"}: ${name}`, "create");
    save();
    closeSheet("addDialog");
    render();
    FX.feedback("complete");
    toast("Nuevo objetivo añadido", "🌱");
  });

  // Misión
  wirePills("missionPointsPills", "missionPoints", (v) => { $("customMissionPointsWrap").hidden = v !== "custom"; });
  wirePills("missionTypePills", "missionType");
  $("missionPactEnabled").addEventListener("change", (e) => { $("missionPactAmountWrap").hidden = !e.target.checked; $("missionPactInfo").hidden = !e.target.checked; });
  $("missionStart").addEventListener("change", () => { $("missionDue").min = $("missionStart").value; if ($("missionDue").value < $("missionStart").value) $("missionDue").value = $("missionStart").value; });
  $("missionForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("missionName").value.trim();
    const xp = $("missionPoints").value === "custom" ? clampInt($("customMissionPoints").value, 1, 10000, 25) : Number($("missionPoints").value);
    const created = dayKey(), start = $("missionStart").value, due = $("missionDue").value, type = $("missionType").value;
    const pactOn = $("missionPactEnabled").checked;
    const pactAmount = pactOn ? clampInt($("missionPactAmount").value, 1, 50, 5) : 0;
    if (!name || !start || !due) return;
    if (start < created || due < start) return alertDialog("Revisa las fechas", "La misión no puede empezar en el pasado ni terminar antes de empezar.");
    if (pactOn && state.coins < pactAmount) return alertDialog("Monedas insuficientes", `Te faltan ${pactAmount - state.coins} monedas para este pacto.`);
    const m = { id: uid(), name, xp, type, created, start, due, pact: pactOn ? { amount: pactAmount, start, status: "active", createdAt: new Date().toISOString(), resolved: false } : null };
    if (pactOn) { state.coins -= pactAmount; logEvent(`Comprometiste ${pactAmount} monedas en el pacto: ${name}`, "purchase", 0, -pactAmount); }
    state.missions.push(m);
    logEvent(`Creaste ${type === "challenge" ? "el desafío" : "la misión"}: ${name} · hasta ${due}`, "create");
    save();
    closeSheet("missionDialog");
    render();
    FX.feedback("complete");
    toast(pactOn ? "Misión creada con pacto activo" : "Misión creada", "🗺️");
  });

  // Artículo de tienda
  $("itemLimitType").addEventListener("change", () => { $("itemLimitWrap").hidden = $("itemLimitType").value !== "limited"; });
  $("itemForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("itemName").value.trim();
    const price = clampInt($("itemPrice").value, 1, 10000, 5);
    const lt = $("itemLimitType").value;
    const limit = lt === "unlimited" ? null : lt === "once" ? 1 : clampInt($("itemLimit").value, 2, 10000, 3);
    if (!name) return;
    state.shopItems.push({ id: uid(), name, description: $("itemDescription").value.trim(), price, limit, purchasedCount: 0, deleted: false, createdAt: new Date().toISOString() });
    logEvent(`Creaste el artículo: ${name}`, "create");
    save();
    closeSheet("itemDialog");
    renderShop();
    toast("Artículo añadido a tu tienda", "🎁");
  });

  // Ficha
  wirePills("avatarPicker", "profileAvatarSelect", () => {
    profileCropState.image = null; $("profileCropWrap").hidden = true; $("profileImageInput").value = "";
    ui.clearImage = true;
  });
  $("profileBirthdayMonth").addEventListener("change", fillBirthdayDays);
  $("profileForm").addEventListener("submit", saveProfileForm);
  $("profileImageInput").addEventListener("change", (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (profileCropState.objectUrl) URL.revokeObjectURL(profileCropState.objectUrl);
    profileCropState.objectUrl = URL.createObjectURL(f);
    const img = $("profileCropImage");
    img.onload = () => { profileCropState.image = img; ui.clearImage = false; $("profileCropWrap").hidden = false; ["profileZoom", "profilePanX", "profilePanY"].forEach((id) => ($(id).value = id === "profileZoom" ? 1 : 0)); updateCropPreview(); };
    img.onerror = () => alertDialog("Imagen no válida", "No se pudo leer ese archivo.");
    img.src = profileCropState.objectUrl;
  });
  ["profileZoom", "profilePanX", "profilePanY"].forEach((id) => $(id).addEventListener("input", updateCropPreview));
  $("clearProfileImage").addEventListener("click", () => {
    ui.clearImage = true;
    profileCropState.image = null; $("profileImageInput").value = ""; $("profileCropWrap").hidden = true;
  });
  $("editProfile").addEventListener("click", () => { closeSheet("profileDialog"); openProfileEdit(); });

  // Diario
  $("saveDiaryNote").addEventListener("click", () => {
    const k = state.diarySelected;
    (state.diary[k] = state.diary[k] || { events: [], note: "" }).note = $("diaryNote").value;
    save(); renderDiary(); toast("Nota guardada en el diario", "📖"); FX.feedback("tick");
  });
  const moveMonth = (n) => { const d = fromKey(state.diaryCursor); d.setDate(1); d.setMonth(d.getMonth() + n); state.diaryCursor = dayKey(d); renderDiary(); FX.feedback("tick"); };
  $("diaryPrev").addEventListener("click", () => moveMonth(-1));
  $("diaryNext").addEventListener("click", () => moveMonth(1));
  $("diaryCalendar").addEventListener("click", (e) => {
    const b = e.target.closest("[data-diary-day]");
    if (!b) return;
    state.diarySelected = b.dataset.diaryDay; renderDiary(); FX.feedback("tick");
  });

  // Ajustes
  const pref = (id, key, after) => $(id).addEventListener("change", (e) => { state.audio[key] = e.target.checked; save(); applyPrefs(); after?.(); });
  pref("sfxEnabled", "sfx", () => FX.sfx("tick"));
  pref("hapticsEnabled", "haptics", () => FX.haptic("tick"));
  pref("reduceMotion", "reduceMotion");
  pref("particlesEnabled", "particles");
  pref("musicEnabled", "musicOn", () => (state.audio.musicOn ? startMusic() : stopMusic()));
  pref("shuffleMusic", "shuffle");
  $("musicVolume").addEventListener("input", (e) => {
    state.audio.music = Number(e.target.value);
    $("musicValue").textContent = e.target.value + "%";
    if (music.el) music.el.volume = state.audio.music / 100;
    GenMusic.setVolume(state.audio.music / 100);
  });
  $("musicVolume").addEventListener("change", save);
  $("musicToggle").addEventListener("click", () => {
    if (musicPlaying()) { stopMusic(); return; }
    if (!state.audio.musicOn) { state.audio.musicOn = true; $("musicEnabled").checked = true; save(); }
    startMusic();
  });
  const skip = (n) => { if (state.audio.musicMode === "theme") { toast("La música del escenario se compone sola: cambia de escenario para cambiar de estilo.", "🎼"); return; } playTrack(n); };
  $("musicNext").addEventListener("click", () => skip(1));
  $("musicPrev").addEventListener("click", () => skip(-1));
  $("musicModePills").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-value]");
    if (!b) return;
    state.audio.musicMode = b.dataset.value;
    setPills("musicModePills", "musicMode", b.dataset.value);
    save();
    if (musicPlaying()) { stopMusic(); startMusic(); }
  });
  $("settingsTabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-settings-tab]");
    if (!b) return;
    setSegment("settingsTabs", "settingsTab", b.dataset.settingsTab);
    $$("[data-settings-panel]").forEach((p) => (p.hidden = p.dataset.settingsPanel !== b.dataset.settingsTab));
  });
}

/* ---------------------------------------------------------
   19. Botones de apertura
   --------------------------------------------------------- */
function wireOpeners() {
  $$(".bottom-nav button").forEach((b) => b.addEventListener("click", () => setView(b.dataset.nav)));
  $("fab").addEventListener("click", () => (ui.view === "missions" ? openMissionSheet() : openHabitSheet()));
  $("habitTabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-habit-tab]");
    if (!b || state.habitTab === b.dataset.habitTab) return;
    state.habitTab = b.dataset.habitTab; save(); renderToday(); FX.feedback("tick");
  });
  $("coinChip").addEventListener("click", () => { renderShop(); openSheet("shopDialog"); });
  $("levelChip").addEventListener("click", () => setView("hero"));
  $("openSettings").addEventListener("click", () => { syncSettingsUi(); setSegment("settingsTabs", "settingsTab", "general"); $$("[data-settings-panel]").forEach((p) => (p.hidden = p.dataset.settingsPanel !== "general")); openSheet("settingsDialog"); });
  $("openProfile").addEventListener("click", () => { renderProfileSheet(); openSheet("profileDialog"); });
  $("openPets").addEventListener("click", () => { renderPets(); openSheet("petsDialog"); });
  $("petTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-pet-tab]"); if (b) { state.petSystem.tab = b.dataset.petTab; renderPets(); } });
  $("openShop").addEventListener("click", () => { renderShop(); openSheet("shopDialog"); });
  $("shopTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-shop-tab]"); if (b) { state.shopTab = b.dataset.shopTab; renderShop(); } });
  $("openTitles").addEventListener("click", () => { state.collectionTab = "titles"; renderCollection(); openSheet("titleDialog"); });
  $("openAchievements").addEventListener("click", () => { state.collectionTab = "achievements"; renderCollection(); openSheet("titleDialog"); });
  $("collectionTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-collection-tab]"); if (b) { state.collectionTab = b.dataset.collectionTab; renderCollection(); } });
  $("openInventory").addEventListener("click", () => { renderInventory(); openSheet("inventoryDialog"); });
  $("openCosmetics").addEventListener("click", () => { ui.cosmeticTab = "background"; ui.previewBg = null; renderCosmetics(); openSheet("cosmeticsDialog"); });
  $("cosmeticTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-cosmetic-tab]"); if (b) { ui.cosmeticTab = b.dataset.cosmeticTab; renderCosmetics(); } });
  $("openFriends").addEventListener("click", () => { openSheet("friendsDialog"); friendsRefresh(); });
  $("openAccount").addEventListener("click", () => { closeSheet("settingsDialog"); accountUi(); openSheet("accountDialog"); });
  $("claimEgg").addEventListener("click", () => {
    const rar = state.petSystem.selectedReward?.rarity || "raro";
    closeSheet("streakEggDialog");
    giveEgg(rar, `Hito de racha de ${state.petSystem.selectedReward?.streak || state.streak} días`);
    save(); render();
  });
  $("claimIncubation").addEventListener("click", () => {
    if (!state.petSystem.activeEggIds.length) return alertDialog("No hay huevo incubándose", "Elige primero un huevo en Mascotas.");
    progressActiveEggs(3); save(); render(); closeSheet("streakEggDialog"); toast("El huevo recibió 3 puntos de incubación", "✨");
  });
  $("petStageBtn").addEventListener("click", (e) => {
    const s = $("petStageBtn");
    s.classList.remove("wiggle"); void s.offsetWidth; s.classList.add("wiggle");
    FX.feedback("pop");
    const r = s.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 3, 10);
    const lines = ["*crrrk* Algo se mueve dentro…", "¡Está calentito!", "Parece contento de verte.", "Tu constancia lo hace crecer.", "🐾 *se acurruca*"];
    toast(pick(lines), "🥚");
  });
  $("resetBtn").addEventListener("click", () => {
    const done = dailyHabits().filter((h) => (h.repeatsToday || 0) > 0);
    if (!done.length) return toast("No hay progreso diario que reiniciar hoy", "🌙");
    confirmDialog("¿Reiniciar el día?", "Se desmarcarán tus hábitos diarios de hoy y se descontará su XP.", "Reiniciar", () => {
      done.forEach((h) => {
        if (h.done) { gainXp(-(h.xpAwarded ?? h.xp)); state.totalDone = Math.max(0, state.totalDone - 1); }
        h.repeatsToday = 0; h.done = false;
      });
      state.maxCombo = 0;
      logEvent("Reiniciaste el progreso diario de hoy", "reset");
      save(); render(); toast("Progreso de hoy reiniciado", "↺");
    });
  });
}

function setDays(days) {
  const set = Array.isArray(days) ? days : [0, 1, 2, 3, 4, 5, 6];
  $$("button", $("habitDays")).forEach((b) => b.classList.toggle("on", set.includes(Number(b.dataset.day))));
}
function getDays() {
  const d = $$("button.on", $("habitDays")).map((b) => Number(b.dataset.day));
  return d.length === 0 || d.length === 7 ? undefined : d;
}
function openHabitSheet(editId) {
  if (Date.now() - (ui.lastSwipe || 0) < 400) return;
  const h = editId ? state.habits.find((x) => x.id === editId) : null;
  ui.editingHabit = h ? h.id : null;
  $("habitForm").reset();
  const period = h ? h.period || "daily" : state.habitTab;
  setPills("habitPeriodPills", "habitPeriod", period);
  $$("button", $("habitPeriodPills")).forEach((b) => (b.disabled = !!h && b.dataset.value !== period));
  $("habitCoinsWrap").hidden = period === "daily";
  $("habitDaysWrap").hidden = period !== "daily";
  $("habitRepeatPeriodLabel").textContent = period === "daily" ? "hoy" : period === "weekly" ? "por semana" : "por mes";
  setPills("habitCategoryPills", "habitCategory", h ? h.category : "Salud");
  const xpPreset = h ? (["10", "20", "30"].includes(String(h.xp)) ? String(h.xp) : "custom") : "20";
  setPills("habitPointsPills", "habitPoints", xpPreset);
  $("customHabitPointsWrap").hidden = xpPreset !== "custom";
  if (h) {
    $("habitName").value = h.name;
    $("customHabitPoints").value = h.xp;
    $("habitRepeats").value = h.targetRepeats || 1;
    $("habitCoins").value = h.coins || 0;
  }
  setDays(h?.days);
  $("habitSheetTitle").textContent = h ? "Editar hábito" : "Nuevo hábito";
  $("habitSubmit").textContent = h ? "Guardar cambios" : "Crear hábito";
  $("habitDelete").hidden = !h;
  openSheet("addDialog");
  if (!h) setTimeout(() => $("habitName").focus(), 350);
}

function openMissionSheet() {
  $("missionForm").reset();
  const d = dayKey();
  $("missionCreated").value = d;
  $("missionStart").value = d; $("missionStart").min = d;
  $("missionDue").value = addDays(d, 7); $("missionDue").min = d;
  setPills("missionPointsPills", "missionPoints", "25");
  setPills("missionTypePills", "missionType", "normal");
  $("customMissionPointsWrap").hidden = true;
  $("missionPactAmountWrap").hidden = true;
  $("missionPactInfo").hidden = true;
  openSheet("missionDialog");
  setTimeout(() => $("missionName").focus(), 350);
}

/* ---------------------------------------------------------
   20. Cuenta y sincronización (Supabase)
   --------------------------------------------------------- */
const SUPABASE_URL = window.RITUAL_SUPABASE_URL || "";
const SUPABASE_KEY = window.RITUAL_SUPABASE_PUBLISHABLE_KEY || "";
let ritualSupabase = null, ritualUser = null, syncTimer = null, cloudPayload = null;

function accountStatus(t) { $("accountStatus").textContent = t; }

function accountUi() {
  const logged = !!ritualUser;
  $("accountForm").hidden = logged;
  $("accountSessionSummary").hidden = !logged;
  $("accountSessionEmail").textContent = logged ? ritualUser.email || "Cuenta conectada" : "";
  $("accountRowState").textContent = logged ? ritualUser.email || "Conectada" : "Sin sesión";
  $("footNote").textContent = logged ? "Tu progreso se sincroniza con tu cuenta ☁️" : "Tus datos se guardan en este dispositivo. Sin presión: cada pequeño paso cuenta ✨";
  if (logged) accountStatus("Sesión iniciada. Los cambios se sincronizan automáticamente.");
}

function queueCloudSave() {
  if (!ritualSupabase || !ritualUser || ui.awaitingSyncChoice) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(async () => {
    const { error } = await ritualSupabase.from("ritual_progress").upsert({ user_id: ritualUser.id, payload: state, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
    if (error) accountStatus("Error al sincronizar: " + error.message);
    syncPublicProfile();
    syncDailyStats();
  }, 1200);
}

let publicSyncTimer = null;
function syncPublicProfile() {
  if (!ritualSupabase || !ritualUser) return;
  clearTimeout(publicSyncTimer);
  publicSyncTimer = setTimeout(() => {
    ritualSupabase.from("ritual_profiles").update(publicProfileRow()).eq("user_id", ritualUser.id).then(() => {});
  }, 1500);
}

async function uploadLocal() {
  const { error } = await ritualSupabase.from("ritual_progress").upsert({ user_id: ritualUser.id, payload: state, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) return accountStatus("Error al subir el progreso: " + error.message);
  ui.awaitingSyncChoice = false;
  $("syncChoice").hidden = true;
  accountStatus("Progreso subido. Los próximos cambios se sincronizarán solos.");
  toast("Progreso sincronizado", "☁️");
}
function useCloud() {
  if (!cloudPayload) return;
  state = migrate(cloudPayload);
  localStorage.setItem(KEY, JSON.stringify(state));
  ui.awaitingSyncChoice = false;
  $("syncChoice").hidden = true;
  render();
  applyPrefs();
  accountStatus("Progreso de la nube cargado en este dispositivo.");
  toast("Progreso de la nube cargado", "☁️");
}

async function loadCloudChoice() {
  if (!ritualSupabase || !ritualUser) return;
  const { data, error } = await ritualSupabase.from("ritual_progress").select("payload,updated_at").eq("user_id", ritualUser.id).maybeSingle();
  if (error) return accountStatus("No se pudo consultar la nube.");
  cloudPayload = data?.payload || null;
  const hasLocal = !!(state.totalXp || state.totalDone || state.missions.length || state.habits.some((h) => !DEFAULT_HABITS.some((d) => d.id === h.id)));
  if (cloudPayload && hasLocal && JSON.stringify(cloudPayload) !== JSON.stringify(state)) {
    ui.awaitingSyncChoice = true;
    $("syncChoice").hidden = false;
    accountStatus("Hay progreso en este dispositivo y en la nube. Elige cuál conservar.");
    accountUi();
    openSheet("accountDialog");
  } else if (cloudPayload) useCloud();
  else if (hasLocal) uploadLocal();
}

async function initAccount() {
  if (!SUPABASE_URL || !SUPABASE_KEY || !window.supabase?.createClient) {
    accountStatus("Cuenta no disponible ahora (sin conexión o sin configurar). Ritual funciona igual en este dispositivo.");
    return;
  }
  ritualSupabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storage: window.localStorage, storageKey: "ritual-auth-v1" },
  });
  const { data } = await ritualSupabase.auth.getSession();
  ritualUser = data.session?.user || null;
  accountUi();
  if (ritualUser) await loadCloudChoice();
  ritualSupabase.auth.onAuthStateChange((event, session) => {
    const was = ritualUser?.id;
    ritualUser = session?.user || null;
    accountUi();
    if (ritualUser && ritualUser.id !== was) { setTimeout(loadCloudChoice, 0); setTimeout(refreshChallenges, 800); }
  });
}

function wireAccount() {
  $("accountForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!ritualSupabase) return accountStatus("La cuenta no está disponible ahora mismo.");
    accountStatus("Entrando…");
    const { error } = await ritualSupabase.auth.signInWithPassword({ email: $("accountEmail").value.trim(), password: $("accountPassword").value });
    if (error) { accountStatus(error.message === "Invalid login credentials" ? "Correo o contraseña incorrectos." : error.message); FX.feedback("error"); }
    else { $("accountPassword").value = ""; toast("Sesión iniciada", "☁️"); }
  });
  $("accountSignup").addEventListener("click", async () => {
    if (!ritualSupabase) return accountStatus("La cuenta no está disponible ahora mismo.");
    const email = $("accountEmail").value.trim(), password = $("accountPassword").value;
    if (!email || password.length < 8) return accountStatus("Escribe tu correo y una contraseña de al menos 8 caracteres.");
    const { error } = await ritualSupabase.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } });
    accountStatus(error ? "No se pudo crear la cuenta: " + error.message : "Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.");
  });
  $("accountSignout").addEventListener("click", async () => {
    if (ritualSupabase) await ritualSupabase.auth.signOut();
    ritualUser = null;
    ui.awaitingSyncChoice = false;
    accountUi();
    accountStatus("Sesión cerrada. Tu copia local sigue en este dispositivo.");
  });
  $("useLocal").addEventListener("click", uploadLocal);
  $("useCloud").addEventListener("click", useCloud);
}

/* ---------------------------------------------------------
   21. Amigos
   --------------------------------------------------------- */
let myPublicProfile = null;
function friendsStatus(t) { $("friendsStatus").textContent = t; }
const friendRow = (p, buttons) => `<article class="task"><div class="avatar small">${safe(p?.avatar || "🌱")}</div><div class="taskmain"><div class="title">@${safe(p?.username || "usuario")}</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${buttons}</div></div></article>`;

async function friendsRefresh() {
  if (!ritualUser || !ritualSupabase) {
    friendsStatus("Inicia sesión en Ajustes → Cuenta para buscar amistades.");
    $("friendsSetup").hidden = true; $("friendsSearch").hidden = true;
    return;
  }
  friendsStatus("Cargando…");
  const q = await ritualSupabase.from("ritual_profiles").select("user_id,username").eq("user_id", ritualUser.id).maybeSingle();
  if (q.error) return friendsStatus("No se pudo cargar Amigos: " + q.error.message);
  myPublicProfile = q.data;
  if (!q.data) {
    friendsStatus("Aún no tienes nombre público.");
    $("friendsSetup").hidden = false; $("friendsSearch").hidden = true;
    return;
  }
  friendsStatus("Tu nombre público: @" + q.data.username);
  $("friendsSetup").hidden = true; $("friendsSearch").hidden = false;
  await friendsLoadLists();
}

async function friendsLoadLists() {
  const me = ritualUser.id;
  const [rq, fs] = await Promise.all([
    ritualSupabase.from("ritual_friend_requests").select("*").eq("receiver_id", me).eq("status", "pending"),
    ritualSupabase.from("ritual_friendships").select("*").or(`user_low.eq.${me},user_high.eq.${me}`),
  ]);
  const reqIds = [...new Set((rq.data || []).map((r) => r.sender_id))];
  const friendIds = (fs.data || []).map((f) => (f.user_low === me ? f.user_high : f.user_low));
  const ids = [...new Set([...reqIds, ...friendIds])];
  const profs = ids.length ? await ritualSupabase.from("ritual_profiles").select("user_id,username,avatar").in("user_id", ids) : { data: [] };
  const map = new Map((profs.data || []).map((p) => [p.user_id, p]));
  $("incomingRequests").innerHTML = (rq.data || []).map((r) => friendRow(map.get(r.sender_id), `<button type="button" class="btn sm" data-act="friend-accept" data-id="${r.id}">Aceptar</button><button type="button" class="ghost sm" data-act="friend-decline" data-id="${r.id}">Rechazar</button><button type="button" class="ghost sm" data-act="friend-profile" data-id="${r.sender_id}">Ver ficha</button>`)).join("") || '<p class="sub">No tienes solicitudes pendientes.</p>';
  $("friendList").innerHTML = friendIds.map((id) => friendRow(map.get(id), `<button type="button" class="btn sm" data-act="friend-challenge" data-id="${id}">⚔️ Desafiar</button><button type="button" class="ghost sm" data-act="friend-profile" data-id="${id}">Ver ficha</button><button type="button" class="ghost sm danger" data-act="friend-remove" data-id="${id}">Eliminar</button>`)).join("") || '<p class="sub">Todavía no tienes amistades. ¡Busca a alguien!</p>';
}

async function searchFriends() {
  const q = $("friendSearchInput").value.trim().toLowerCase().replace(/\s+/g, "_");
  const box = $("friendSearchResults");
  if (!q || !ritualSupabase) { box.innerHTML = '<p class="sub">Escribe un nombre público.</p>'; return; }
  box.innerHTML = '<p class="sub">Buscando…</p>';
  const r = await ritualSupabase.from("ritual_profiles").select("user_id,username,avatar").ilike("username", q.replace(/[%*,()]/g, "") + "%").neq("user_id", ritualUser.id).limit(8);
  if (r.error || !r.data?.length) { box.innerHTML = '<p class="sub">No encontramos a nadie con ese nombre.</p>'; return; }
  box.innerHTML = r.data.map((p) => friendRow(p, `<button type="button" class="btn sm" data-act="friend-send" data-id="${p.user_id}">Enviar solicitud</button><button type="button" class="ghost sm" data-act="friend-profile" data-id="${p.user_id}">Ver ficha</button>`)).join("");
}

async function sendFriendRequest(receiver) {
  const me = ritualUser.id;
  const old = await ritualSupabase.from("ritual_friend_requests").select("id,status").or(`and(sender_id.eq.${me},receiver_id.eq.${receiver}),and(sender_id.eq.${receiver},receiver_id.eq.${me})`).eq("status", "pending").limit(1);
  if (old.data?.length) return toast("Ya hay una solicitud pendiente", "⏳");
  const r = await ritualSupabase.from("ritual_friend_requests").insert({ sender_id: me, receiver_id: receiver });
  if (r.error) toast("No se pudo enviar: " + r.error.message, "⚠️");
  else { toast("Solicitud enviada", "📨"); FX.feedback("tick"); }
}

async function respondRequest(id, accept) {
  if (accept) {
    const r = await ritualSupabase.rpc("accept_ritual_friend_request", { request_id: id });
    if (r.error) return friendsStatus("No se pudo aceptar: " + r.error.message);
    toast("¡Nueva amistad!", "🤝"); FX.feedback("complete");
  } else {
    await ritualSupabase.from("ritual_friend_requests").update({ status: "declined", updated_at: new Date().toISOString() }).eq("id", id);
  }
  friendsLoadLists();
}

function removeFriend(id) {
  confirmDialog("¿Eliminar amistad?", "Dejarás de ver los datos que esta persona comparte solo con amigos.", "Eliminar", async () => {
    const [low, high] = [ritualUser.id, id].sort();
    await ritualSupabase.from("ritual_friendships").delete().eq("user_low", low).eq("user_high", high);
    friendsLoadLists();
  });
}

async function areFriends(otherId) {
  const [a, b] = [ritualUser.id, otherId].sort();
  const r = await ritualSupabase.from("ritual_friendships").select("user_low").eq("user_low", a).eq("user_high", b).maybeSingle();
  return !!r.data;
}

async function openFriendProfile(id) {
  const r = await ritualSupabase.rpc("get_ritual_public_profile", { target: id });
  if (r.error || !r.data) return toast("No se pudo abrir la ficha", "⚠️");
  // El servidor solo devuelve los datos que la persona decidió compartir contigo.
  const p = r.data, isFriend = !!p.is_friend;
  const show = (k) => p[k] !== undefined && p[k] !== null;
  const bn = PROFILE_COSMETICS.find((c) => c.id === p.equipped_banner);
  const bg = PROFILE_COSMETICS.find((c) => c.id === p.equipped_background);
  const stats = [["level", "Nivel", p.level], ["xp", "XP", p.xp], ["coins", "Monedas", p.coins], ["streak", "Racha", p.streak], ["completed", "Completados", p.completed]]
    .filter(([k]) => show(k)).map(([, label, val]) => `<div class="mini-stat"><b>${safe(val ?? "—")}</b>${label}</div>`).join("");
  const bd = p.birthday ? `<div class="mini-stat"><b>🎂 ${safe(p.birthday.split("-").reverse().join("/"))}</b>cumpleaños</div>` : "";
  $("friendProfileContent").innerHTML = `
    <div class="profile-sheet-banner" style="${bn ? `background-image:url(&quot;${cosmeticUrl(bn)}&quot;)` : ""}"></div>
    <div class="profile-hero"><div class="avatar large">${safe(p.avatar || "🌱")}</div><div><h2>@${safe(p.username)}</h2><div class="sub">${isFriend ? "🤝 Amistad" : "Ficha pública"}${bg ? ` · Escenario: ${safe(bg.name)}` : ""}</div></div></div>
    ${show("description") && p.description ? `<p class="profile-description">${safe(p.description)}</p>` : ""}
    <div class="mini-stats">${stats}${bd}</div>
    ${!stats && !bd ? '<p class="sub">Esta persona mantiene su ficha en privado.</p>' : ""}`;
  openSheet("friendProfileDialog");
}

/* ---------------------------------------------------------
   22. Inicio
   --------------------------------------------------------- */
function startTour() {
  closeSheet("settingsDialog");
  Tour.start(() => { state.tourDone = true; save(); });
}

/* ---------------------------------------------------------
   Extras: copia de seguridad, diario/estadísticas y recorrido
   --------------------------------------------------------- */
function exportBackup() {
  const data = JSON.stringify({ app: "ritual", version: 2, exportedAt: new Date().toISOString(), state }, null, 1);
  const blob = new Blob([data], { type: "application/json" });
  const name = `ritual-copia-${dayKey()}.json`;
  const file = new File([blob], name, { type: "application/json" });
  if (navigator.canShare && navigator.canShare({ files: [file] }) && /Android|iPhone|iPad/i.test(navigator.userAgent)) {
    navigator.share({ files: [file], title: "Copia de Ritual" }).catch(() => downloadBlob(blob, name));
  } else downloadBlob(blob, name);
  state.lastBackup = new Date().toISOString();
  save();
  toast("Copia de seguridad creada", "💾");
}
function downloadBlob(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function importBackup(file) {
  const reader = new FileReader();
  reader.onload = () => {
    let data;
    try { data = JSON.parse(reader.result); } catch (_) { return alertDialog("Archivo no válido", "Ese archivo no es una copia de Ritual."); }
    const s = data && data.state ? data.state : data;
    if (!s || !Array.isArray(s.habits) || typeof s.totalXp !== "number") return alertDialog("Archivo no válido", "Ese archivo no es una copia de Ritual.");
    const when = data.exportedAt ? new Date(data.exportedAt).toLocaleString("es") : "fecha desconocida";
    confirmDialog("¿Restaurar copia?", `Se reemplazará tu progreso actual por la copia del ${when} (${s.totalXp} XP, nivel ${levelOf(s.totalXp)}).`, "Restaurar", () => {
      state = migrate(s);
      currentSceneId = null;
      save(); render(); applyPrefs();
      toast("Copia restaurada", "💾");
    });
  };
  reader.readAsText(file);
}

function wireExtras() {
  $("exportBackup").addEventListener("click", exportBackup);
  $("importBackupInput").addEventListener("change", (e) => { const f = e.target.files?.[0]; if (f) importBackup(f); e.target.value = ""; });
  $("startTour").addEventListener("click", startTour);
  $("startTour2").addEventListener("click", startTour);
  $("openReminders").addEventListener("click", () => { closeSheet("settingsDialog"); openReminders(); });
  $("diaryTabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-diary-tab]");
    if (!b) return;
    ui.diaryTab = b.dataset.diaryTab;
    setSegment("diaryTabs", "diaryTab", ui.diaryTab);
    $("diaryCalPanel").hidden = ui.diaryTab !== "calendar";
    $("diaryStatsPanel").hidden = ui.diaryTab !== "stats";
    if (ui.diaryTab === "stats") renderStats();
    FX.feedback("tick");
  });
  setSegment("diaryTabs", "diaryTab", "calendar");
}

function init() {
  FX.init();
  applyPrefs();
  wireSheets();
  wireSwipe();
  wireForms();
  wireOpeners();
  wireAccount();
  $("searchFriend").addEventListener("click", searchFriends);
  $("friendSearchInput").addEventListener("keydown", (e) => { if (e.key === "Enter") searchFriends(); });

  rollover();
  checkRewards();
  save();
  render();
  setSegment("habitTabs", "habitTab", state.habitTab);

  wireExtras();
  initSocial();

  // Recorrido guiado: automático la primera vez; a quienes ya usaban Ritual se les ofrece una vez.
  if (!state.tourDone) {
    const fresh = !state.totalDone && !state.totalXp;
    setTimeout(() => {
      if (fresh) startTour();
      else if (!state.tourOffered) { state.tourOffered = true; save(); toast("Hay un recorrido guiado nuevo", "🧭", { label: "Ver", run: startTour }); }
    }, 900);
  }

  // La música sólo puede empezar tras una interacción del usuario.
  document.addEventListener("pointerdown", () => { if (state.audio.musicOn) startMusic(); }, { once: true });

  // Revisar el cambio de día al volver a la app o a medianoche.
  document.addEventListener("visibilitychange", () => { if (!document.hidden && state.date !== dayKey()) render(); });
  setInterval(() => { if (state.date !== dayKey()) render(); }, 60000);

  initAccount().catch((err) => accountStatus("No se pudo conectar con la cuenta: " + err.message));

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch((err) => console.warn("Ritual offline:", err)));
  }
}

document.addEventListener("DOMContentLoaded", init);
