/* =========================================================
   Ritual — invitaciones y racha compartida
   · Cada beta tester tiene 3 códigos de un solo uso (función
     my_invite_codes en Supabase). Por cada amigo que entra con
     uno: +30 monedas y el título «Embajador de Ritual».
   · «Compartir mi racha»: arma una imagen vertical para
     historias con la racha, el nivel y la mascota compañera.
   · Un enlace con ?codigo=AM-XXXXXX deja el código ya escrito
     en la pantalla de entrada.
   La carga beta.js y usa los globales de app.js y pets.js.
   ========================================================= */
(() => {
  const APP_URL = "https://miguelionlon.github.io/Ritual-/";
  const INVITE_COINS = 30;
  const TITLE = "Embajador de Ritual";
  const $id = (x) => document.getElementById(x);
  const sb = () => (typeof ritualSupabase !== "undefined" ? ritualSupabase : null);
  const user = () => (typeof ritualUser !== "undefined" ? ritualUser : null);

  /* ---------- Código desde el enlace ---------- */
  const linkCode = new URLSearchParams(location.search).get("codigo");
  if (linkCode) {
    const fill = () => {
      const input = $id("gateCode");
      if (!input) return false;
      if (!input.value) input.value = linkCode.toUpperCase().slice(0, 32);
      return true;
    };
    if (!fill()) {
      const watch = new MutationObserver(() => { if (fill()) watch.disconnect(); });
      watch.observe(document.body, { childList: true, subtree: true });
      setTimeout(() => watch.disconnect(), 30000);
    }
  }

  /* ---------- Título de recompensa ---------- */
  if (typeof SPECIAL_TITLES !== "undefined" && !SPECIAL_TITLES.some((t) => t.name === TITLE)) {
    SPECIAL_TITLES.push({ name: TITLE, price: 0, req: "Que un amigo entre a la beta con tu invitación", check: (s) => (s.invitesUsed || 0) >= 1 });
  }

  /* ---------- Interfaz ---------- */
  const css = document.createElement("style");
  css.textContent = `
    #inviteDialog .inv-code { display:flex; align-items:center; gap:10px; padding:12px 14px; margin:8px 0; border-radius:14px;
      background: rgba(255,255,255,.06); border:1px solid rgba(255,255,255,.1); }
    #inviteDialog .inv-code b { font: 800 18px/1 ui-monospace, monospace; letter-spacing:.08em; flex:1; }
    #inviteDialog .inv-code.used { opacity:.55; }
    #inviteDialog .inv-code.used b { text-decoration: line-through; }
    #inviteDialog .inv-reward { margin-top:10px; font-size:13px; }
    #inviteDialog .inv-empty { text-align:center; padding:16px 0; }
  `;
  document.head.appendChild(css);

  const anchor = $id("openFeedback") || $id("startTour");
  if (anchor) {
    anchor.insertAdjacentHTML("beforebegin",
      '<button type="button" class="row-btn" id="openInvites"><span>🎟️ Invita a tus amigos</span><small>3 códigos</small></button>' +
      '<button type="button" class="row-btn" id="openShareStreak"><span>📸 Compartir mi racha</span><small>Historias</small></button>');
  }

  document.body.insertAdjacentHTML("beforeend", `
  <dialog id="inviteDialog" class="sheet">
    <form method="dialog">
      <div class="sheet-handle"></div>
      <h2>🎟️ Invita a tus amigos</h2>
      <p class="sub">Tienes 3 códigos de un solo uso para la beta. Por cada amigo que entre ganas <b>${INVITE_COINS} 🪙</b>, y con el primero desbloqueas el título <b>${TITLE}</b>.</p>
      <div id="inviteList"><p class="sub inv-empty">Cargando tus códigos…</p></div>
      <p class="sub inv-reward" id="inviteReward"></p>
      <div class="actions"><button type="button" class="ghost" data-close>Cerrar</button></div>
    </form>
  </dialog>`);

  // Se carga después del arranque: cierre propio para la hoja.
  $id("inviteDialog").addEventListener("click", (e) => { if (e.target.closest("[data-close]") || e.target === $id("inviteDialog")) $id("inviteDialog").close(); });

  const open = (id) => { if (typeof closeSheet === "function") closeSheet("settingsDialog"); if (typeof openSheet === "function") openSheet(id); else $id(id).showModal(); };
  const note = (msg, icon) => { if (typeof toast === "function") toast(msg, icon); };

  /* ---------- Códigos ---------- */
  let codes = [];
  async function loadCodes() {
    const client = sb();
    if (!client || !user() || !navigator.onLine) return null;
    const { data, error } = await client.rpc("my_invite_codes");
    if (error || !Array.isArray(data)) return null;
    codes = data;
    reward();
    return codes;
  }

  // Recompensas: una vez por código usado (awardCoinsOnce no repite).
  function reward() {
    if (typeof state === "undefined") return;
    const used = codes.filter((c) => c.used);
    const before = state.invitesUsed || 0;
    state.invitesUsed = Math.max(before, used.length);
    let changed = state.invitesUsed !== before;
    used.forEach((c) => {
      if (typeof awardCoinsOnce === "function" && awardCoinsOnce("invite:" + c.code, INVITE_COINS, "Un amigo entró con tu invitación")) changed = true;
    });
    if (state.invitesUsed >= 1 && state.qualifiedTitles && !state.qualifiedTitles[TITLE]) {
      state.qualifiedTitles[TITLE] = true;
      changed = true;
      note(`Desbloqueaste el título «${TITLE}». Reclámalo gratis en la tienda.`, "🏅");
    }
    if (changed) { if (typeof save === "function") save(); if (typeof render === "function") render(); }
  }

  const inviteText = (code) => `Te invito a la beta de Ritual, la app que convierte tus hábitos en un videojuego 🎮🔥 Mi código: ${code}`;
  const inviteUrl = (code) => `${APP_URL}?codigo=${encodeURIComponent(code)}`;

  async function shareCode(code) {
    const text = inviteText(code), url = inviteUrl(code);
    if (navigator.share) {
      try { await navigator.share({ title: "Ritual · invitación a la beta", text, url }); return; }
      catch (e) { if (e && e.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); note("Invitación copiada. Pégala donde quieras.", "📋"); }
    catch (_) { note(`Tu código: ${code}`, "🎟️"); }
  }

  function renderList() {
    const box = $id("inviteList");
    if (!codes.length) { box.innerHTML = '<p class="sub inv-empty">No se pudieron cargar tus códigos. Revisa tu conexión e inténtalo de nuevo.</p>'; return; }
    box.innerHTML = codes.map((c) => `
      <div class="inv-code ${c.used ? "used" : ""}">
        <b>${c.code}</b>
        ${c.used ? '<small>✅ Usado</small>' : `<button type="button" class="btn sm" data-share="${c.code}">Compartir</button>`}
      </div>`).join("");
    const n = codes.filter((c) => c.used).length;
    $id("inviteReward").textContent = n ? `Amigos que entraron: ${n} de 3 · +${n * INVITE_COINS} 🪙 ganadas` : "Cuando un amigo use tu código, la recompensa aparece aquí.";
  }

  $id("inviteList").addEventListener("click", (e) => {
    const b = e.target.closest("[data-share]");
    if (b) shareCode(b.dataset.share);
  });

  $id("openInvites")?.addEventListener("click", async () => {
    open("inviteDialog");
    if (!user()) { $id("inviteList").innerHTML = '<p class="sub inv-empty">Inicia sesión para ver tus códigos.</p>'; return; }
    await loadCodes();
    renderList();
  });

  // Revisa en silencio si alguien usó tus códigos mientras no estabas.
  const startCheck = setInterval(() => { if (user() && sb()) { clearInterval(startCheck); loadCodes(); } }, 3000);
  setTimeout(() => clearInterval(startCheck), 60000);

  /* ---------- Imagen de racha ---------- */
  const loadImg = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

  async function streakImage() {
    const W = 1080, H = 1920, c = document.createElement("canvas");
    c.width = W; c.height = H;
    const x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#2a0d12"); g.addColorStop(0.55, "#140c0d"); g.addColorStop(1, "#0b0607");
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    const glow = x.createRadialGradient(W / 2, 820, 40, W / 2, 820, 520);
    glow.addColorStop(0, "rgba(239,85,79,.45)"); glow.addColorStop(1, "rgba(239,85,79,0)");
    x.fillStyle = glow; x.fillRect(0, 0, W, H);
    x.textAlign = "center";

    const logo = await loadImg("./ritual-logo.png");
    if (logo) x.drawImage(logo, W / 2 - 110, 190, 220, 220);
    x.fillStyle = "#f7ece3"; x.font = "800 64px system-ui, sans-serif";
    x.fillText("RITUAL", W / 2, 480);

    const streak = state.streak || 0;
    x.font = "190px system-ui, 'Noto Color Emoji', sans-serif";
    x.fillText("🔥", W / 2, 780);
    x.fillStyle = "#f3c77f"; x.font = "900 300px system-ui, sans-serif";
    x.fillText(String(streak), W / 2, 1090);
    x.fillStyle = "#f7ece3"; x.font = "800 66px system-ui, sans-serif";
    x.fillText(streak === 1 ? "día de racha" : "días de racha", W / 2, 1190);

    const lv = typeof levelOf === "function" ? levelOf(state.totalXp || 0) : null;
    x.fillStyle = "rgba(247,236,227,.75)"; x.font = "600 44px system-ui, sans-serif";
    x.fillText(`${lv ? `Nivel ${lv} · ` : ""}${state.totalDone || 0} hábitos cumplidos`, W / 2, 1270);

    const pet = typeof companion === "function" ? companion() : null;
    if (pet && typeof speciesOf === "function" && typeof petFrame === "function") {
      const sp = speciesOf(pet), fr = petFrame(pet), sheet = await loadImg("./" + sp.sheet);
      if (sheet) {
        const s = sheet.width / 8;
        x.drawImage(sheet, fr.col * s, fr.row * s, s, s, W / 2 - 170, 1320, 340, 340);
        x.fillStyle = "rgba(247,236,227,.8)"; x.font = "600 38px system-ui, sans-serif";
        x.fillText(`Mi ${sp.name} crece conmigo`, W / 2, 1700);
      }
    }
    x.fillStyle = "#ef554f"; x.font = "800 40px system-ui, sans-serif";
    x.fillText("Tus hábitos convertidos en un juego", W / 2, 1790);
    x.fillStyle = "rgba(247,236,227,.6)"; x.font = "600 32px system-ui, sans-serif";
    x.fillText("miguelionlon.github.io/Ritual-", W / 2, 1845);
    return new Promise((ok) => c.toBlob(ok, "image/png"));
  }

  async function shareStreak() {
    if (typeof state === "undefined") return;
    if (typeof closeSheet === "function") closeSheet("settingsDialog");
    note("Preparando tu imagen…", "📸");
    const blob = await streakImage();
    if (!blob) return note("No se pudo crear la imagen.", "⚠️");
    const file = new File([blob], `ritual-racha-${state.streak || 0}.png`, { type: "image/png" });
    const text = `Llevo ${state.streak || 0} días de racha en Ritual 🔥 ${APP_URL}`;
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], text }); return; }
      catch (e) { if (e && e.name === "AbortError") return; }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = file.name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    note("Imagen guardada. Súbela a tus historias.", "📸");
  }
  $id("openShareStreak")?.addEventListener("click", shareStreak);

  // Ofrece compartir al llegar a 7, 14, 21, 30, 50 y 100 días (una vez cada hito).
  const MILESTONES = [7, 14, 21, 30, 50, 100];
  setInterval(() => {
    if (typeof state === "undefined" || !state.streak) return;
    const m = state.streak;
    if (!MILESTONES.includes(m)) return;
    state.shareOffers = state.shareOffers || {};
    const k = `${m}:${state.streakRun || 1}`;
    if (state.shareOffers[k]) return;
    state.shareOffers[k] = true;
    if (typeof save === "function") save();
    if (typeof toast === "function") toast(`¡${m} días de racha! Compártelo en tus historias`, "🔥", { label: "Compartir", run: shareStreak });
  }, 4000);
})();
