/* =========================================================
   Ritual — estadísticas
   Todo se calcula a partir del diario y del historial que
   ya guarda la app, así que funciona también con datos viejos.
   ========================================================= */
"use strict";

const COMPLETE_KINDS = ["habit-complete", "mission-complete", "periodic-complete"];
const UNCHECK_KINDS = ["habit-uncheck", "mission-uncheck", "periodic-uncheck"];

function completionsOn(key) {
  const evs = state.diary[key]?.events || [];
  return Math.max(0, evs.filter((e) => COMPLETE_KINDS.includes(e.kind)).length - evs.filter((e) => UNCHECK_KINDS.includes(e.kind)).length);
}

/* ¿El hábito h se completó ese día? Usa el id guardado o, en datos viejos, el nombre. */
function habitDoneOn(h, key) {
  const evs = state.diary[key]?.events || [];
  let n = 0;
  for (const e of evs) {
    const mine = e.hid ? e.hid === h.id : (e.text || "").endsWith(": " + h.name);
    if (!mine) continue;
    if (e.kind === "habit-complete") n++;
    if (e.kind === "habit-uncheck") n--;
  }
  if (key === state.date) return !!h.done;
  return n > 0;
}

function renderStats() {
  const box = $("diaryStatsPanel");
  if (!box) return;
  const today = dayKey();

  // Resumen de los últimos 30 días
  let considered = 0, met = 0;
  for (let i = 1; i <= 30; i++) {
    const k = addDays(today, -i), h = state.history[k];
    if (h === "rest" || h === undefined) continue;
    considered++;
    if (h === true || h === "protected") met++;
  }
  const pct30 = considered ? Math.round((met / considered) * 100) : 0;

  // Mapa de calor: 26 semanas, columnas = semanas, filas = días (L..D)
  const weeks = 26;
  const start = addDays(periodKey("week", today), -7 * (weeks - 1));
  let maxC = 1;
  const cells = [];
  for (let w = 0; w < weeks; w++) for (let d = 0; d < 7; d++) {
    const k = addDays(start, w * 7 + d);
    const c = k > today ? -1 : completionsOn(k);
    if (c > maxC) maxC = c;
    cells.push({ k, c, w, d, goal: state.history[k] === true || (k === today && dailyHabits().length && dailyDoneCount() >= dailyGoalCount()) });
  }
  const level = (c) => (c <= 0 ? 0 : Math.min(4, Math.ceil((c / maxC) * 4)));
  const months = [];
  for (let w = 0; w < weeks; w++) {
    const k = addDays(start, w * 7);
    const m = fromKey(k).getMonth();
    if (w === 0 || fromKey(addDays(start, (w - 1) * 7)).getMonth() !== m) months.push({ w, label: cap(fromKey(k).toLocaleDateString("es", { month: "short" }).replace(".", "")) });
  }
  const heat = `<div class="heat-wrap"><div class="heat-months" style="grid-template-columns:repeat(${weeks},1fr)">${months.map((m) => `<span style="grid-column:${m.w + 1}">${m.label}</span>`).join("")}</div>
    <div class="heat" style="grid-template-columns:repeat(${weeks},1fr)">${cells.map((c) => `<i class="h${c.c < 0 ? "x" : level(c.c)} ${c.goal ? "goal" : ""}" style="grid-column:${c.w + 1};grid-row:${c.d + 1}" data-heat="${c.k}" title="${c.k}: ${Math.max(0, c.c)}"></i>`).join("")}</div>
    <div class="heat-legend"><span>Menos</span><i class="h0"></i><i class="h1"></i><i class="h2"></i><i class="h3"></i><i class="h4"></i><span>Más</span></div></div>`;

  // Por día de la semana (últimas 12 semanas)
  const wd = Array.from({ length: 7 }, () => ({ met: 0, n: 0 }));
  for (let i = 1; i <= 84; i++) {
    const k = addDays(today, -i), h = state.history[k];
    if (h === undefined || h === "rest") continue;
    const d = weekdayOf(k);
    wd[d].n++;
    if (h === true || h === "protected") wd[d].met++;
  }
  const wdPct = wd.map((x) => (x.n ? Math.round((x.met / x.n) * 100) : null));
  const valid = wdPct.map((p, i) => [p, i]).filter(([p]) => p !== null);
  const worst = valid.length >= 3 ? valid.reduce((a, b) => (b[0] < a[0] ? b : a)) : null;
  const best = valid.length >= 3 ? valid.reduce((a, b) => (b[0] > a[0] ? b : a)) : null;
  const dayNames = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábados", "domingos"];
  const weekBars = `<div class="vbars">${wdPct.map((p, i) => `<div class="vbar"><div class="vbar-track"><i style="height:${p ?? 0}%"></i></div><b>${p === null ? "–" : p + "%"}</b><span>${WEEKDAYS[i]}</span></div>`).join("")}</div>
    ${worst && best && worst[1] !== best[1] ? `<p class="sub insight">💡 Tus mejores días son los <b>${dayNames[best[1]]}</b>; los <b>${dayNames[worst[1]]}</b> te cuestan más. Prueba un hábito más pequeño ese día.</p>` : '<p class="sub insight">Usa Ritual unas semanas más para ver qué días te cuestan.</p>'}`;

  // Por hábito (últimos 30 días, solo días en que le tocaba)
  const habits = state.habits.filter(isDaily).map((h) => {
    let n = 0, ok = 0;
    for (let i = 0; i < 30; i++) {
      const k = addDays(today, -i);
      if (!isScheduled(h, k)) continue;
      if (state.history[k] === undefined && k !== today) continue;
      n++;
      if (habitDoneOn(h, k)) ok++;
    }
    return { h, pct: n ? Math.round((ok / n) * 100) : 0, n };
  }).sort((a, b) => b.pct - a.pct);
  const habitBars = habits.length ? habits.map(({ h, pct, n }) => `<div class="hbar"><div class="hbar-top"><span>${safe(h.name)}</span><b>${n ? pct + "%" : "—"}</b></div><div class="bar"><div class="fill" style="width:${pct}%;background:${CATEGORY_COLORS[h.category] || "var(--accent)"}"></div></div></div>`).join("") : '<p class="sub">Aún no tienes hábitos diarios.</p>';

  // Últimos 6 meses
  const monthsData = [];
  const now = fromKey(today);
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    let total = 0;
    for (let n = 1; n <= days; n++) total += completionsOn(dayKey(new Date(d.getFullYear(), d.getMonth(), n)));
    monthsData.push({ label: cap(d.toLocaleDateString("es", { month: "short" }).replace(".", "")), total });
  }
  const mMax = Math.max(1, ...monthsData.map((m) => m.total));
  const monthBars = `<div class="vbars months">${monthsData.map((m) => `<div class="vbar"><div class="vbar-track"><i style="height:${(m.total / mMax) * 100}%"></i></div><b>${m.total}</b><span>${m.label}</span></div>`).join("")}</div>`;

  box.innerHTML = `
    <div class="mini-stats four">
      <div class="mini-stat"><b>${state.bestStreak || state.streak || 0} 🔥</b>mejor racha</div>
      <div class="mini-stat"><b>${pct30}%</b>meta cumplida (30 días)</div>
      <div class="mini-stat"><b>${state.daysAtGoal || 0}</b>días con meta</div>
      <div class="mini-stat"><b>${state.totalDone || 0}</b>completados en total</div>
    </div>
    <div class="stat-block glass"><h3>Tu constancia</h3><p class="sub">Cada cuadro es un día; más intenso = más hábitos completados. Toca uno para verlo en el Diario.</p>${heat}</div>
    <div class="stat-block glass"><h3>Por día de la semana</h3><p class="sub">Porcentaje de días con la meta cumplida (últimas 12 semanas).</p>${weekBars}</div>
    <div class="stat-block glass"><h3>Por hábito</h3><p class="sub">Cuántas veces lo cumpliste en los días que te tocaba (últimos 30 días).</p>${habitBars}</div>
    <div class="stat-block glass"><h3>Últimos 6 meses</h3><p class="sub">Hábitos y misiones completados por mes.</p>${monthBars}</div>`;

  box.querySelector(".heat")?.addEventListener("click", (e) => {
    const k = e.target.dataset?.heat;
    if (!k || k > today) return;
    state.diarySelected = k; state.diaryCursor = k;
    ui.diaryTab = "calendar";
    setSegment("diaryTabs", "diaryTab", "calendar");
    $("diaryCalPanel").hidden = false; $("diaryStatsPanel").hidden = true;
    renderDiary();
    FX.feedback("tick");
  });
}
