/* =========================================================
   Ritual — compartir mi racha
   · «Compartir mi racha»: arma una imagen vertical para
     historias con la racha, el nivel y la mascota compañera.
   · Ofrece compartir al llegar a 7, 14, 21, 30, 50 y 100 días.
   Usa los globales de app.js y pets.js.
   ========================================================= */
(() => {
  const APP_URL = "https://miguelionlon.github.io/Ritual-/";
  const $id = (x) => document.getElementById(x);
  const note = (msg, icon) => { if (typeof toast === "function") toast(msg, icon); };

  const anchor = $id("startTour");
  if (anchor) {
    anchor.insertAdjacentHTML("beforebegin",
      '<button type="button" class="row-btn" id="openShareStreak"><span>📸 Compartir mi racha</span><small>Historias</small></button>');
  }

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
