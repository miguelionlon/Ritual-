/* =========================================================
   Ritual — recorrido guiado
   Ilumina cada parte de la app con un foco, desenfoca el resto
   y explica para qué sirve. Usa setView() de app.js para
   cambiar de sección cuando hace falta.
   ========================================================= */
"use strict";

const Tour = (() => {
  const STEPS = [
    { view: "today", title: "¡Bienvenido a Ritual!", text: "Aquí tus hábitos se convierten en una aventura: ganas experiencia, monedas, títulos y mascotas que crecen contigo. Te muestro todo en un minuto." },
    { view: "today", sel: "#ringWrap", title: "Tu progreso del día", text: "El anillo se llena a medida que completas tus hábitos diarios. Al llegar al 100% hay celebración." },
    { view: "today", sel: ".hero .stats", title: "XP, racha y total", text: "La XP te sube de nivel cada 100 puntos. La racha 🔥 cuenta los días seguidos en que cumples tu meta diaria (el 60% de tus hábitos)." },
    { view: "today", sel: "#questCard", title: "Misión de hoy", text: "Completa 3 hábitos en el día y ganas 30 XP extra." },
    { view: "today", sel: "#habitTabs", title: "Tipos de hábito", text: "Diarios, semanales o mensuales. Los semanales y mensuales se completan una vez por ciclo y pueden dar monedas." },
    { view: "today", sel: "#tasks .task", title: "Marcar un hábito", text: "Toca ＋ para marcarlo y − para corregir. Toca el nombre para editarlo (también qué días te toca) y desliza a la izquierda para borrarlo." },
    { view: "today", sel: "#fab", title: "Añadir", text: "Con este botón creas hábitos nuevos. En la sección Misiones crea misiones." },
    { view: "today", sel: ".week-card", title: "Tu semana", text: "Cada día con la meta cumplida se ilumina. Cumple 5 días en una semana y abres un cofre con un huevo de regalo." },
    { view: "missions", sel: ".bottom-nav [data-nav='missions']", title: "Misiones", text: "Objetivos puntuales con fecha, como «ordenar el escritorio». Puedes apostar monedas en un pacto para comprometerte más." },
    { view: "hero", sel: "#profileCard", title: "Tu ficha", text: "Tu nivel, rango y títulos. Toca el avatar para ver la ficha completa o editarla." },
    { view: "hero", sel: ".tiles", title: "Tu equipo", text: "Mascotas, tienda, colección, inventario, escenarios y amigos. Todo lo que ganas se gasta o se luce aquí." },
    { view: "hero", sel: "#petShowcase", title: "Tu mascota", text: "Cada día que cumples tu meta, tu huevo se agrieta un poco hasta eclosionar, y después tu mascota crece. Hay cinco mascotas, una por rareza, y tu compañera te da un poder." },
    { view: "hero", sel: "#challengesCard", title: "Desafíos", text: "Reta a tus amigos: racha compartida, duelo semanal de XP o misión en equipo." },
    { view: "diary", sel: "#diaryTabs", title: "Diario y estadísticas", text: "El calendario guarda todo lo que haces. En Estadísticas ves tu constancia del año, tus mejores días y cómo va cada hábito." },
    { view: "today", sel: "#coinChip", title: "Monedas", text: "Se ganan al cumplir metas, rachas y logros. Tócalas para ir a la tienda." },
    { view: "today", sel: "#openSettings", title: "Ajustes", text: "Recordatorios en el teléfono, música, sonidos, copia de seguridad y este recorrido cuando quieras repetirlo." },
    { view: "today", title: "¡Listo, aventurero!", text: "Empieza por un hábito pequeño. Cada paso cuenta. ✨" },
  ];

  let i = 0, root = null, onEnd = null;

  function build() {
    root = document.createElement("div");
    root.className = "tour";
    root.innerHTML = `
      <div class="tour-shade t-top"></div><div class="tour-shade t-bottom"></div><div class="tour-shade t-left"></div><div class="tour-shade t-right"></div>
      <div class="tour-ring"></div>
      <div class="tour-card" role="dialog" aria-live="polite">
        <div class="tour-dots"></div>
        <h3 class="tour-title"></h3>
        <p class="tour-text"></p>
        <div class="tour-actions">
          <button type="button" class="ghost sm" data-tour="skip">Omitir</button>
          <span style="flex:1"></span>
          <button type="button" class="ghost sm" data-tour="back">Atrás</button>
          <button type="button" class="btn sm" data-tour="next">Siguiente</button>
        </div>
      </div>`;
    document.body.appendChild(root);
    root.addEventListener("click", (e) => {
      const a = e.target.closest("[data-tour]")?.dataset.tour;
      if (a === "next") go(i + 1);
      else if (a === "back") go(i - 1);
      else if (a === "skip") end();
    });
    window.addEventListener("resize", place);
    document.addEventListener("keydown", key);
  }
  function key(e) { if (!root) return; if (e.key === "Escape") end(); if (e.key === "ArrowRight") go(i + 1); if (e.key === "ArrowLeft") go(i - 1); }

  function rectOf(step) {
    if (!step.sel) return null;
    const el = document.querySelector(step.sel);
    if (!el || !el.offsetParent && getComputedStyle(el).position !== "fixed") return null;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const pad = 8;
    return { top: r.top - pad, left: r.left - pad, width: r.width + pad * 2, height: r.height + pad * 2 };
  }

  function place() {
    if (!root) return;
    const step = STEPS[i], r = rectOf(step);
    const W = window.innerWidth, H = window.innerHeight;
    const [t, b, l, rr] = ["t-top", "t-bottom", "t-left", "t-right"].map((c) => root.querySelector("." + c));
    const ring = root.querySelector(".tour-ring"), card = root.querySelector(".tour-card");
    if (!r) {
      Object.assign(t.style, { top: 0, left: 0, width: W + "px", height: H + "px" });
      [b, l, rr].forEach((x) => (x.style.height = "0"));
      ring.style.opacity = 0;
      card.style.top = Math.max(20, H / 2 - card.offsetHeight / 2) + "px";
      card.style.left = Math.max(12, W / 2 - card.offsetWidth / 2) + "px";
      return;
    }
    const top = Math.max(0, r.top), bottom = Math.min(H, r.top + r.height);
    Object.assign(t.style, { top: 0, left: 0, width: W + "px", height: top + "px" });
    Object.assign(b.style, { top: bottom + "px", left: 0, width: W + "px", height: Math.max(0, H - bottom) + "px" });
    Object.assign(l.style, { top: top + "px", left: 0, width: Math.max(0, r.left) + "px", height: bottom - top + "px" });
    Object.assign(rr.style, { top: top + "px", left: r.left + r.width + "px", width: Math.max(0, W - r.left - r.width) + "px", height: bottom - top + "px" });
    Object.assign(ring.style, { top: r.top + "px", left: r.left + "px", width: r.width + "px", height: r.height + "px", opacity: 1 });
    const ch = card.offsetHeight, cw = card.offsetWidth;
    let cy = r.top + r.height + 14;
    if (cy + ch > H - 12) cy = r.top - ch - 14;
    if (cy < 12) cy = Math.min(H - ch - 12, Math.max(12, H / 2 - ch / 2));
    card.style.top = cy + "px";
    card.style.left = Math.min(W - cw - 12, Math.max(12, r.left + r.width / 2 - cw / 2)) + "px";
  }

  function go(n) {
    if (n < 0) return;
    if (n >= STEPS.length) return end();
    i = n;
    const step = STEPS[i];
    if (step.view && typeof setView === "function" && ui.view !== step.view) setView(step.view, true);
    root.querySelector(".tour-title").textContent = step.title;
    root.querySelector(".tour-text").textContent = step.text;
    root.querySelector(".tour-dots").innerHTML = STEPS.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("");
    root.querySelector("[data-tour='back']").style.visibility = i === 0 ? "hidden" : "visible";
    root.querySelector("[data-tour='next']").textContent = i === STEPS.length - 1 ? "¡Empezar!" : "Siguiente";
    root.classList.remove("show");
    const el = step.sel && document.querySelector(step.sel);
    if (el && el.getBoundingClientRect) {
      const r = el.getBoundingClientRect();
      if (r.top < 70 || r.bottom > window.innerHeight - 100) el.scrollIntoView({ block: "center", behavior: "instant" in window ? "instant" : "auto" });
    }
    setTimeout(() => { place(); root.classList.add("show"); }, 260);
    if (window.FX) FX.feedback("pop");
  }

  function start(cb) {
    if (root) return;
    onEnd = cb;
    build();
    go(0);
  }
  function end() {
    if (!root) return;
    window.removeEventListener("resize", place);
    document.removeEventListener("keydown", key);
    root.classList.remove("show");
    const r = root; root = null;
    setTimeout(() => r.remove(), 300);
    if (typeof setView === "function") setView("today", true);
    onEnd && onEnd();
  }
  return { start, end, active: () => !!root };
})();
