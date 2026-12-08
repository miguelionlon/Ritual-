/* =========================================================
   Ritual — estado de ánimo (fase de prueba)
   · Marca tu ánimo varias veces al día: 5 niveles + etiquetas.
   · Se guarda en el diario de cada día (state.diary[día].moods)
     y se sincroniza con tu cuenta como el resto del progreso.
     Nunca aparece en el perfil ni lo ven tus amigos.
   · Resumen del día, relación ánimo–hábitos (con 7+ días de
     datos) y un mensaje de cuidado si varios días van muy mal.
   Solo se activa con el interruptor de pruebas (ver lab.js).
   ========================================================= */
(() => {
  if (!window.RitualLab?.on) return;
  const $id = (x) => document.getElementById(x);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const LEVELS = [
    { v: 1, e: "😣", t: "Muy mal" },
    { v: 2, e: "😕", t: "Mal" },
    { v: 3, e: "😐", t: "Normal" },
    { v: 4, e: "🙂", t: "Bien" },
    { v: 5, e: "😄", t: "Muy bien" },
  ];
  const TAGS = ["cansado", "estresado", "ansioso", "triste", "tranquilo", "motivado", "feliz", "con energía"];
  const MOOD_XP = 2;
  const emoji = (v) => LEVELS[Math.max(1, Math.min(5, Math.round(v))) - 1].e;
  const label = (v) => LEVELS[Math.max(1, Math.min(5, Math.round(v))) - 1].t;
  const today = () => (typeof state !== "undefined" && state.date) || (typeof dayKey === "function" ? dayKey() : new Date().toISOString().slice(0, 10));
  const entryOf = (key) => (state.diary[key] || (state.diary[key] = { events: [], note: "" }));
  const moodsOf = (key) => (state.diary[key]?.moods || []);
  const avg = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
  const fmt1 = (n) => n.toFixed(1).replace(".", ",");

  /* ---------- Estilos ---------- */
  const css = document.createElement("style");
  css.textContent = `
    .mood-card { padding: 14px 16px; margin: 12px 0; }
    .mood-card h3 { font-size: 15px; margin: 0 0 8px; color: #f5d9bf; }
    .mood-faces { display: flex; justify-content: space-between; gap: 6px; }
    .mood-faces button { flex: 1; font: 26px/1 'Noto Color Emoji', system-ui; padding: 10px 0; border-radius: 14px;
      background: rgba(255,255,255,.05); border: 1px solid var(--line); cursor: pointer; transition: transform .15s; }
    .mood-faces button:active { transform: scale(.9); }
    .mood-faces button.on { background: rgba(var(--accent-rgb), .28); border-color: rgba(var(--accent-rgb), .8); }
    .mood-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
    .mood-tags button { font-size: 12px; padding: 5px 10px; border-radius: 999px; background: rgba(255,255,255,.05);
      border: 1px solid var(--line); color: var(--muted); cursor: pointer; }
    .mood-tags button.on { color: #fff; background: rgba(var(--accent-rgb), .3); border-color: rgba(var(--accent-rgb), .8); }
    .mood-extra { display: flex; gap: 8px; margin-top: 10px; }
    .mood-extra input { flex: 1; min-width: 0; }
    .mood-log { margin-top: 10px; display: grid; gap: 4px; font-size: 13px; color: var(--muted); }
    .mood-summary { margin-top: 10px; font-size: 13px; line-height: 1.45; color: var(--muted); }
    .mood-summary b { color: var(--gold); }
    .mood-week { display: flex; align-items: flex-end; gap: 6px; height: 64px; margin-top: 10px; }
    .mood-week div { flex: 1; text-align: center; font-size: 11px; color: var(--muted); }
    .mood-week i { display: block; margin: 0 auto 4px; width: 70%; border-radius: 6px 6px 2px 2px; background: linear-gradient(180deg, var(--accent-2), var(--accent)); }
    .mood-care { margin-top: 10px; padding: 12px; border-radius: 14px; background: rgba(120,170,255,.1); border: 1px solid rgba(120,170,255,.35); font-size: 13px; line-height: 1.45; }
    .mood-care a { color: #9cc4ff; font-weight: 700; }
  `;
  document.head.appendChild(css);

  /* ---------- Guardar ---------- */
  function addMood(v, tags, note) {
    const key = today();
    const e = entryOf(key);
    e.moods = e.moods || [];
    e.moods.push({ at: new Date().toISOString(), v, tags: tags.slice(0, 8), note: (note || "").slice(0, 200) });
    if (typeof logEvent === "function") logEvent(`Registraste tu ánimo: ${emoji(v)} ${label(v)}`, "mood");
    state.moodXpDays = state.moodXpDays || {};
    if (!state.moodXpDays[key] && typeof gainXp === "function") {
      state.moodXpDays[key] = true;
      gainXp(MOOD_XP);
      if (typeof toast === "function") toast(`Ánimo registrado · +${MOOD_XP} XP`, emoji(v));
    } else if (typeof toast === "function") toast("Ánimo registrado", emoji(v));
    if (typeof save === "function") save();
    if (typeof render === "function") render(); else paint();
  }

  /* ---------- Análisis ---------- */
  const part = (iso) => { const h = new Date(iso).getHours(); return h < 12 ? "mañana" : h < 19 ? "tarde" : "noche"; };

  function daySummary(key) {
    const ms = moodsOf(key);
    if (!ms.length) return "";
    const a = avg(ms.map((m) => m.v));
    const parts = {};
    ms.forEach((m) => { (parts[part(m.at)] = parts[part(m.at)] || []).push(m.v); });
    const byPart = ["mañana", "tarde", "noche"].filter((p) => parts[p]).map((p) => `${p} ${emoji(avg(parts[p]))}`).join(" · ");
    const tagCount = {};
    ms.forEach((m) => (m.tags || []).forEach((t) => { tagCount[t] = (tagCount[t] || 0) + 1; }));
    const topTags = Object.entries(tagCount).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([t]) => t);
    let trend = "";
    if (ms.length >= 2) {
      const d = ms[ms.length - 1].v - ms[0].v;
      trend = d >= 1 ? " Tu ánimo fue mejorando durante el día." : d <= -1 ? " Tu ánimo bajó a medida que avanzó el día." : " Tu ánimo se mantuvo parejo.";
    }
    return `Ánimo promedio: <b>${emoji(a)} ${fmt1(a)} de 5</b> (${ms.length} ${ms.length === 1 ? "registro" : "registros"}).` +
      (byPart ? ` ${esc(byPart.charAt(0).toUpperCase() + byPart.slice(1))}.` : "") + trend + (topTags.length ? ` Lo que más marcaste: ${esc(topTags.join(", "))}.` : "");
  }

  // Hábitos cumplidos cada día, a partir de los eventos del diario.
  function doneHabitsOf(key) {
    const done = new Set();
    (state.diary[key]?.events || []).forEach((e) => {
      if (!e.hid) return;
      if (e.kind === "habit-complete") done.add(e.hid);
      if (e.kind === "habit-uncheck") done.delete(e.hid);
    });
    return done;
  }

  // «Los días que haces X, tu ánimo es mejor»: solo con 7+ días con ánimo.
  function insight() {
    const days = Object.keys(state.diary || {}).filter((k) => moodsOf(k).length).sort().slice(-60);
    if (days.length < 7) return days.length ? `Con 7 días de registros te muestro qué hábitos se relacionan con tu ánimo (llevas ${days.length}).` : "";
    let best = null;
    (state.habits || []).forEach((h) => {
      const withH = [], without = [];
      days.forEach((k) => (doneHabitsOf(k).has(h.id) ? withH : without).push(avg(moodsOf(k).map((m) => m.v))));
      if (withH.length < 3 || without.length < 3) return;
      const diff = avg(withH) - avg(without);
      if (!best || Math.abs(diff) > Math.abs(best.diff)) best = { h, diff, a: avg(withH), b: avg(without) };
    });
    if (!best || Math.abs(best.diff) < 0.4) return "Todavía no aparece un hábito que cambie mucho tu ánimo. Sigue registrando.";
    return best.diff > 0
      ? `Los días que cumples <b>${esc(best.h.name)}</b> tu ánimo promedio es <b>${fmt1(best.a)}</b>; los que no, <b>${fmt1(best.b)}</b>.`
      : `Los días con <b>${esc(best.h.name)}</b> tu ánimo promedio es <b>${fmt1(best.a)}</b> y sin él <b>${fmt1(best.b)}</b>. Quizás conviene revisarlo.`;
  }

  // Varios días seguidos muy mal → mensaje de cuidado con la línea *4141 (Chile, gratuita, 24/7).
  function needsCare() {
    const keys = [];
    let k = today();
    for (let i = 0; i < 3; i++) { keys.push(k); k = typeof addDays === "function" ? addDays(k, -1) : k; }
    const vals = keys.map((d) => avg(moodsOf(d).map((m) => m.v)));
    return vals.every((v) => v !== null && v <= 1.5);
  }
  const careHtml = () => `<div class="mood-care">💙 Estos días han sido difíciles. No tienes que pasarlo solo: hablar con alguien de confianza ayuda.
    Si sientes que no puedes más, en Chile puedes llamar gratis al <a href="tel:*4141">*4141</a>, la línea de prevención del suicidio, disponible las 24 horas.</div>`;

  function weekBars(endKey) {
    let html = "";
    for (let i = 6; i >= 0; i--) {
      const k = typeof addDays === "function" ? addDays(endKey, -i) : endKey;
      const a = avg(moodsOf(k).map((m) => m.v));
      const d = new Date(k + "T12:00:00").toLocaleDateString("es", { weekday: "narrow" });
      html += `<div><i style="height:${a ? Math.round(8 + (a / 5) * 40) : 3}px;opacity:${a ? 1 : .25}"></i>${a ? emoji(a) : "·"}<br>${d}</div>`;
    }
    return `<div class="mood-week">${html}</div>`;
  }

  /* ---------- Interfaz ---------- */
  let pick = { v: 0, tags: [] };

  function pickerHtml(prefix) {
    return `
      <div class="mood-faces" data-mood-faces="${prefix}">${LEVELS.map((l) => `<button type="button" data-mood-v="${l.v}" aria-label="${l.t}" class="${pick.v === l.v ? "on" : ""}">${l.e}</button>`).join("")}</div>
      <div class="mood-tags" data-mood-tags="${prefix}" ${pick.v ? "" : "hidden"}>${TAGS.map((t) => `<button type="button" data-mood-tag="${t}" class="${pick.tags.includes(t) ? "on" : ""}">${t}</button>`).join("")}</div>
      <div class="mood-extra" ${pick.v ? "" : "hidden"}><input id="moodNote_${prefix}" maxlength="200" placeholder="Nota corta (opcional)"><button type="button" class="btn sm" data-mood-save="${prefix}">Guardar</button></div>`;
  }

  // Tarjeta en la pantalla Hoy, debajo de la misión diaria.
  const quest = $id("questCard");
  if (quest) quest.insertAdjacentHTML("afterend", '<div class="mood-card glass" id="moodToday"></div>');
  // Tarjeta en el diario, dentro del día seleccionado.
  const dStats = $id("diaryStats");
  if (dStats) dStats.insertAdjacentHTML("afterend", '<div class="mood-card" id="moodDiary" style="padding:12px 0 0;margin:0"></div>');

  function paintToday() {
    const box = $id("moodToday");
    if (!box) return;
    const ms = moodsOf(today());
    const last = ms[ms.length - 1];
    box.innerHTML = `<h3>¿Cómo te sientes ahora?${last ? ` <small style="color:var(--muted);font-weight:400">· último: ${last ? emoji(last.v) : ""}</small>` : ""}</h3>` + pickerHtml("t") + (needsCare() ? careHtml() : "");
  }

  function paintDiary() {
    const box = $id("moodDiary");
    if (!box || typeof state === "undefined") return;
    const key = state.diarySelected || today();
    const ms = moodsOf(key);
    const isToday = key === today();
    const log = ms.map((m) => `<div>${new Date(m.at).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })} · ${emoji(m.v)} ${label(m.v)}${m.tags?.length ? ` · ${esc(m.tags.join(", "))}` : ""}${m.note ? ` · «${esc(m.note)}»` : ""}</div>`).join("");
    const sum = daySummary(key);
    const ins = insight();
    box.innerHTML = `<h3>Ánimo del día</h3>` +
      (isToday ? pickerHtml("d") : "") +
      (log ? `<div class="mood-log">${log}</div>` : `<div class="mood-log">${isToday ? "Aún no registras tu ánimo hoy." : "No registraste tu ánimo este día."}</div>`) +
      (sum ? `<div class="mood-summary">${sum}</div>` : "") +
      weekBars(key) +
      (ins ? `<div class="mood-summary">${ins}</div>` : "") +
      (isToday && needsCare() ? careHtml() : "") +
      `<div id="moodAiSlot"></div>`;
    window.RitualMood?.onDiaryPainted?.(key, box);
  }

  function paint() { paintToday(); paintDiary(); }

  document.addEventListener("click", (e) => {
    const f = e.target.closest("[data-mood-v]");
    if (f && f.closest("[data-mood-faces]")) { pick.v = Number(f.dataset.moodV); paint(); return; }
    const t = e.target.closest("[data-mood-tag]");
    if (t) { const x = t.dataset.moodTag; pick.tags = pick.tags.includes(x) ? pick.tags.filter((y) => y !== x) : [...pick.tags, x]; paint(); return; }
    const s = e.target.closest("[data-mood-save]");
    if (s && pick.v) {
      const note = $id("moodNote_" + s.dataset.moodSave)?.value || "";
      addMood(pick.v, pick.tags, note);
      pick = { v: 0, tags: [] };
      paint();
    }
  });

  // Repinta después de cada render de la app.
  if (typeof render === "function") {
    const base = render;
    window.render = function () { const r = base.apply(this, arguments); try { paint(); } catch (_) { /* no romper la app */ } return r; };
  }
  paint();

  window.RitualMood = { moodsOf, daySummary, emoji, label, avg, paint };
})();
