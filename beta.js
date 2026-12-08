/* =========================================================
   Ritual — beta
   Etiqueta «Beta» con número de versión, formulario para enviar
   opiniones o errores y registro automático de fallas.
   Todo se guarda en Supabase (ritual_feedback y ritual_errors);
   la app solo puede enviar, nunca leer.
   Carga después de app.js y usa sus globales.
   ========================================================= */
const APP_VERSION = "0.9.1";

(() => {
  const device = () => {
    const standalone = matchMedia("(display-mode: standalone)").matches ? "app" : "navegador";
    return `${navigator.userAgent} · ${screen.width}x${screen.height} · ${standalone}`.slice(0, 300);
  };
  const currentView = () => (typeof ui !== "undefined" && ui.view) || "";
  const userId = () => (typeof ritualUser !== "undefined" && ritualUser?.id) || null;
  const client = () => (typeof ritualSupabase !== "undefined" ? ritualSupabase : null);

  /* ---------- Estilos ---------- */
  const css = document.createElement("style");
  css.textContent = `
    .beta-tag { display: inline-block; margin-left: 6px; padding: 1px 6px; border-radius: 6px; font: 800 9px/1.5 system-ui, sans-serif;
      letter-spacing: .08em; vertical-align: middle; color: #fff; background: rgba(var(--accent-rgb), .55); border: 1px solid rgba(var(--accent-rgb), .9); }
    .beta-version { text-align: center; margin: 12px 0 0; font-size: 12px; }
    #feedbackDialog textarea { width: 100%; min-height: 120px; }
    #feedbackDialog .count { display: block; text-align: right; font-size: 12px; color: var(--muted); margin-top: 4px; }
  `;
  document.head.appendChild(css);

  /* ---------- Etiqueta y versión ---------- */
  const brand = document.querySelector(".brand-text b");
  if (brand) brand.insertAdjacentHTML("afterend", '<span class="beta-tag">BETA</span>');

  const tourRow = document.getElementById("startTour");
  if (tourRow) {
    tourRow.insertAdjacentHTML("afterend",
      '<button type="button" class="row-btn" id="openFeedback"><span>🐞 Enviar opinión o error</span><small>Beta</small></button>' +
      '<a class="row-btn" href="./privacidad.html" target="_blank" rel="noopener" style="color:inherit;text-decoration:none"><span>🔒 Política de privacidad</span><small>Ver</small></a>');
  }
  const settingsActions = document.querySelector("#settingsDialog > .actions");
  if (settingsActions) settingsActions.insertAdjacentHTML("beforebegin", `<p class="sub beta-version">Ritual v${APP_VERSION} · Beta</p>`);

  // Aviso de privacidad en la pantalla de crear cuenta (la arma gate.js).
  const addPrivacyNote = () => {
    const status = document.querySelector('#betaGate [data-step="auth"] [data-status]');
    if (!status || document.getElementById("gatePrivacyNote")) return !!status;
    status.insertAdjacentHTML("afterend",
      '<p class="sub" id="gatePrivacyNote" style="font-size:13px;margin:8px 0 4px">Al continuar aceptas la ' +
      '<a href="./privacidad.html" target="_blank" rel="noopener" style="color:var(--gold)">política de privacidad</a>.</p>');
    return true;
  };
  if (!addPrivacyNote()) {
    const watch = new MutationObserver(() => { if (addPrivacyNote()) watch.disconnect(); });
    watch.observe(document.body, { childList: true });
    setTimeout(() => watch.disconnect(), 30000);
  }

  /* ---------- Formulario de opinión ---------- */
  document.body.insertAdjacentHTML("beforeend", `
  <dialog id="feedbackDialog" class="sheet">
    <form id="feedbackForm" method="dialog" autocomplete="off">
      <div class="sheet-handle"></div>
      <h2>🐞 Tu opinión</h2>
      <p class="sub">Estás usando una beta. Cuéntanos qué falló o qué te gustaría ver: lo leemos todo.</p>
      <div class="field">¿Qué quieres enviar?
        <div class="pill-select" id="feedbackKindPills">
          <button type="button" data-value="error" class="on">🐞 Un error</button>
          <button type="button" data-value="idea">💡 Una idea</button>
          <button type="button" data-value="opinion">💬 Opinión</button>
        </div>
      </div>
      <label class="field"><span id="feedbackLabel">¿Qué pasó? ¿Qué estabas haciendo?</span>
        <textarea id="feedbackMessage" maxlength="2000" rows="5" required></textarea>
        <span class="count" id="feedbackCount">0 / 2000</span>
      </label>
      <label class="field">Correo o usuario de Discord (opcional, para responderte)
        <input id="feedbackContact" maxlength="120" autocapitalize="off">
      </label>
      <p class="sub" id="feedbackStatus" aria-live="polite"></p>
      <div class="actions">
        <button type="button" class="ghost" data-close>Cancelar</button>
        <button type="submit" class="btn" id="feedbackSend">Enviar</button>
      </div>
    </form>
  </dialog>`);

  let kind = "error";
  let lastSent = 0;
  const labels = {
    error: "¿Qué pasó? ¿Qué estabas haciendo?",
    idea: "¿Qué te gustaría que tuviera Ritual?",
    opinion: "¿Qué te parece Ritual hasta ahora?",
  };
  const $id = (x) => document.getElementById(x);
  const status = (t) => { $id("feedbackStatus").textContent = t; };

  $id("feedbackKindPills").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-value]");
    if (!b) return;
    kind = b.dataset.value;
    $id("feedbackKindPills").querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
    $id("feedbackLabel").textContent = labels[kind];
  });
  $id("feedbackMessage").addEventListener("input", (e) => {
    $id("feedbackCount").textContent = `${e.target.value.length} / 2000`;
  });

  $id("feedbackForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const message = $id("feedbackMessage").value.trim();
    if (message.length < 3) return status("Escribe un poco más para que podamos entenderlo.");
    if (Date.now() - lastSent < 30000) return status("Espera unos segundos antes de enviar otro mensaje.");
    const sb = client();
    if (!sb || !navigator.onLine) return status("Sin conexión. Tu mensaje sigue aquí: inténtalo cuando tengas internet.");
    $id("feedbackSend").disabled = true;
    status("Enviando…");
    const { error } = await sb.from("ritual_feedback").insert({
      kind, message,
      contact: $id("feedbackContact").value.trim() || null,
      user_id: userId(),
      app_version: APP_VERSION,
      view: currentView(),
      device: device(),
    });
    $id("feedbackSend").disabled = false;
    if (error) return status("No se pudo enviar. Inténtalo de nuevo en un rato.");
    lastSent = Date.now();
    $id("feedbackMessage").value = "";
    $id("feedbackCount").textContent = "0 / 2000";
    status("");
    $id("feedbackDialog").close();
    if (typeof toast === "function") toast("¡Gracias! Mensaje enviado", "💌");
  });

  function openFeedback() {
    status("");
    if (!$id("feedbackContact").value && typeof ritualUser !== "undefined" && ritualUser?.email) $id("feedbackContact").value = ritualUser.email;
    if (typeof closeSheet === "function") closeSheet("settingsDialog");
    if (typeof openSheet === "function") openSheet("feedbackDialog");
    else $id("feedbackDialog").showModal();
  }
  $id("openFeedback")?.addEventListener("click", openFeedback);

  /* ---------- Registro automático de errores ---------- */
  const seen = new Set();
  const queue = [];
  let sentErrors = 0;
  const MAX_ERRORS = 5;

  function report(message, source, stack) {
    message = String(message || "Error desconocido").slice(0, 500);
    if (/^Script error\.?$/.test(message) || /ResizeObserver/.test(message)) return;
    if (seen.has(message) || sentErrors + queue.length >= MAX_ERRORS) return;
    seen.add(message);
    queue.push({
      message,
      source: source ? String(source).slice(0, 300) : null,
      stack: stack ? String(stack).slice(0, 2000) : null,
      app_version: APP_VERSION,
      view: currentView(),
      device: device(),
    });
    flush();
  }

  let flushing = false;
  async function flush() {
    const sb = client();
    if (flushing || !queue.length || !sb || !navigator.onLine) return;
    flushing = true;
    while (queue.length && sentErrors < MAX_ERRORS) {
      const row = queue.shift();
      row.user_id = userId();
      sentErrors++;
      try { await sb.from("ritual_errors").insert(row); } catch (_) { /* no bloquear la app */ }
    }
    flushing = false;
  }

  window.addEventListener("error", (e) => {
    if (e.target && e.target !== window) return; // imágenes o archivos que no cargaron
    report(e.message, e.filename ? `${e.filename}:${e.lineno}:${e.colno}` : "", e.error?.stack);
  });
  window.addEventListener("unhandledrejection", (e) => {
    const r = e.reason;
    report(r?.message || String(r), "promesa", r?.stack);
  });
  // Errores ocurridos antes de que la cuenta estuviera lista.
  const waitClient = setInterval(() => { if (client()) { clearInterval(waitClient); flush(); } }, 1000);
  setTimeout(() => clearInterval(waitClient), 60000);
  window.addEventListener("online", flush);

  // Invitaciones y racha compartida (invite.js).
  const inv = document.createElement("script");
  inv.src = "./invite.js";
  document.body.appendChild(inv);

  // Mascotas pixel art y evolución con botón (pet/px-*.js + evolve.js).
  let pxLeft = 2;
  const pxDone = () => { if (--pxLeft) return; const ev = document.createElement("script"); ev.src = "./evolve.js"; document.body.appendChild(ev); };
  ["brotin", "buho"].forEach((id) => {
    const s = document.createElement("script");
    s.src = `./pet/px-${id}.js`;
    s.onload = s.onerror = pxDone;
    document.body.appendChild(s);
  });

  // Estado de ánimo (mood.js).
  const mood = document.createElement("script");
  mood.src = "./mood.js";
  document.body.appendChild(mood);

  // Limpia restos de pruebas anteriores guardados en el teléfono.
  try { ["ritual-lab", "ritual-ai", "ritual-ai-ok"].forEach((k) => localStorage.removeItem(k)); } catch (_) { /* nada */ }
})();
