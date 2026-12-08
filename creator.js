/* =========================================================
   Ritual — cosas del creador, regalos y eventos
   · Quién es creador lo decide el servidor (tabla ritual_admins):
     nadie puede activarlo desde su teléfono.
   · El creador tiene: título «Creador de Ritual», insignia ✦ junto a su
     nombre (la ven todos), marco «Corona del Creador», fondo y banner
     «Salón del Creador», aura dorada en su mascota, la Kitsune
     Celestial y el Panel del creador (estadísticas, regalos, eventos
     y opiniones).
   · Para todos: los regalos del creador llegan solos y los eventos de
     XP doble se aplican mientras duran.
   Carga después de evolve.js.
   ========================================================= */
(() => {
  const $c = (id) => document.getElementById(id);
  const CREATOR_TITLE = "Creador de Ritual";
  const CREATOR_FRAME = "Corona del Creador";
  const PET_ID = "kitsune_celestial";
  let isCreator = false, checkedFor = null, creators = [], events = [], lastStats = null;
  const client = () => (typeof ritualSupabase !== "undefined" ? ritualSupabase : null);
  const user = () => (typeof ritualUser !== "undefined" ? ritualUser : null);

  /* ---------- Salón del Creador (fondo y banner dibujados) ---------- */
  function salon(w, h, banner) {
    let r = 9137;
    const rnd = () => ((r = (r * 1664525 + 1013904223) >>> 0) / 4294967296);
    const cx = banner ? w * 0.5 : w / 2, cy = banner ? h * 0.5 : h * 0.3, R = banner ? h * 0.34 : w * 0.2;
    let rays = "";
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + 0.08, a2 = a + 0.07, L = Math.max(w, h) * 1.2;
      rays += `<polygon points="${cx},${cy} ${cx + Math.cos(a) * L},${cy + Math.sin(a) * L} ${cx + Math.cos(a2) * L},${cy + Math.sin(a2) * L}" fill="#ffd77a" opacity="${(0.05 + rnd() * 0.07).toFixed(3)}"/>`;
    }
    let stars = "";
    for (let i = 0; i < (banner ? 90 : 160); i++) {
      const s = rnd() < 0.9 ? 0.6 + rnd() : 1.6 + rnd() * 1.4;
      stars += `<circle cx="${(rnd() * w).toFixed(1)}" cy="${(rnd() * h * (banner ? 1 : 0.75)).toFixed(1)}" r="${s.toFixed(2)}" fill="${rnd() < 0.3 ? "#ffe3a1" : "#fff"}" opacity="${(0.3 + rnd() * 0.7).toFixed(2)}"/>`;
    }
    const k = (R * 2) / 76;
    const emblem = `<g transform="translate(${cx - 50 * k} ${cy - 50 * k}) scale(${k})">
      <circle cx="50" cy="50" r="46" fill="url(#cg)" opacity="0.35"/>
      <circle cx="50" cy="50" r="38" fill="#1a0c22" stroke="url(#gold)" stroke-width="5"/>
      <circle cx="50" cy="50" r="31" fill="none" stroke="#ffd77a" stroke-width="0.8" opacity="0.6"/>
      <path d="M36 74V26h21c12 0 19 6 19 16 0 7-4 12-11 15l15 17H64L50 59h-1v15zm13-27h8c5 0 8-2 8-5s-3-5-8-5h-8z" fill="url(#gold)"/>
      <path d="M30 14 l6 6 l8 -10 l6 10 l6 -10 l8 10 l6 -6 l-3 14 h-34 z" fill="url(#gold)" transform="translate(0 -6)"/></g>`;
    const col = (x, cw, top) => `<g><rect x="${x}" y="${top}" width="${cw}" height="${h - top}" fill="url(#pil)"/><rect x="${x - cw * 0.18}" y="${top - cw * 0.3}" width="${cw * 1.36}" height="${cw * 0.3}" fill="url(#gold)" opacity="0.85"/><rect x="${x + cw * 0.15}" y="${top}" width="${cw * 0.08}" height="${h - top}" fill="#ffd77a" opacity="0.18"/></g>`;
    const cols = banner ? col(w * 0.06, w * 0.035, h * 0.12) + col(w * 0.9, w * 0.035, h * 0.12) + col(w * 0.2, w * 0.025, h * 0.3) + col(w * 0.77, w * 0.025, h * 0.3)
      : col(w * 0.04, w * 0.12, h * 0.36) + col(w * 0.84, w * 0.12, h * 0.36);
    const floor = banner ? "" : `<rect y="${h * 0.8}" width="${w}" height="${h * 0.2}" fill="url(#floor)"/><path d="M${w * 0.3} ${h} L${w * 0.45} ${h * 0.8} H${w * 0.55} L${w * 0.7} ${h} Z" fill="#8c1d2b" opacity="0.75"/><line x1="0" y1="${h * 0.8}" x2="${w}" y2="${h * 0.8}" stroke="#ffd77a" stroke-width="2" opacity="0.5"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"><defs>
      <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#170a24"/><stop offset="0.55" stop-color="#2a1030"/><stop offset="1" stop-color="#07030a"/></linearGradient>
      <radialGradient id="glow" cx="${cx / w}" cy="${cy / h}" r="0.6"><stop offset="0" stop-color="#ffcf6b" stop-opacity="0.55"/><stop offset="0.35" stop-color="#ff9f4a" stop-opacity="0.15"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
      <radialGradient id="cg"><stop offset="0" stop-color="#fff2c4"/><stop offset="1" stop-color="#ffcf6b" stop-opacity="0"/></radialGradient>
      <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset="0.45" stop-color="#f3c35a"/><stop offset="1" stop-color="#a8701f"/></linearGradient>
      <linearGradient id="pil" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1c0d22"/><stop offset="0.5" stop-color="#3a1d3c"/><stop offset="1" stop-color="#12070f"/></linearGradient>
      <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1424"/><stop offset="1" stop-color="#060205"/></linearGradient></defs>
      <rect width="${w}" height="${h}" fill="url(#bg)"/>${rays}<rect width="${w}" height="${h}" fill="url(#glow)"/>${stars}${cols}${floor}${emblem}</svg>`;
  }
  const svgUrl = (svg) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  // Se registran para todos, para que cualquiera vea el banner del creador en su ficha; solo el creador los ve en la tienda.
  if (!PROFILE_COSMETICS.some((c) => c.id === "bg-creator")) {
    PROFILE_COSMETICS.push(
      { id: "bg-creator", type: "background", name: "Salón del Creador", price: 0, exclusive: true, path: svgUrl(salon(720, 1440, false)) },
      { id: "bn-creator", type: "banner", name: "Salón del Creador", price: 0, exclusive: true, path: svgUrl(salon(1500, 300, true)) },
    );
    THEMES["bg-creator"] = {
      name: "Salón del Creador", accent: "#f3c35a", accent2: "#ffe7a3", rgb: "243,195,90", bar: "#12070f",
      particles: "dust", pcolor: "255,215,120",
      font: { family: "Cinzel", query: "Cinzel:wght@600;700;800" },
      voice: { wave: "triangle", mul: 1, chord: [659.3, 987.8, 1318.5], arp: 0.08 },
      music: "cosmos",
    };
  }
  const baseCosmetics = window.renderCosmetics;
  window.renderCosmetics = function () {
    if (isCreator) return baseCosmetics.apply(this, arguments);
    const hidden = [];
    for (let i = PROFILE_COSMETICS.length - 1; i >= 0; i--) if (PROFILE_COSMETICS[i].exclusive) hidden.unshift(...PROFILE_COSMETICS.splice(i, 1));
    try { return baseCosmetics.apply(this, arguments); } finally { PROFILE_COSMETICS.push(...hidden); }
  };

  /* ---------- Estilos ---------- */
  document.head.insertAdjacentHTML("beforeend", `<style>
    .creator-badge { display: inline-grid; place-items: center; margin-left: 6px; padding: 1px 7px; border-radius: 999px; font: 800 11px/1.5 var(--display, serif); letter-spacing: .04em;
      color: #2a1606; background: linear-gradient(100deg, #fff0b8, #f3c35a 40%, #fff6d6 50%, #f3c35a 60%, #b07a25); background-size: 220% 100%; animation: cr-shine 3.2s linear infinite; vertical-align: middle; box-shadow: 0 0 10px rgba(243,195,90,.55); white-space: nowrap; }
    @keyframes cr-shine { from { background-position: 120% 0; } to { background-position: -120% 0; } }
    .title-chip.creator-title { color: #2a1606; border-color: #ffe7a3; background: linear-gradient(100deg, #fff0b8, #f3c35a 40%, #fffbe8 50%, #f3c35a 60%, #c48a2c); background-size: 220% 100%; animation: cr-shine 3.2s linear infinite; box-shadow: 0 0 14px rgba(243,195,90,.6); }
    .avatar.frame-creator { border-color: #ffd77a; box-shadow: 0 0 0 3px #3d2408, 0 0 0 5px #ffd77a55, 0 0 26px #ffcf6bcc; animation: cr-frame 2.6s ease-in-out infinite; position: relative; }
    .avatar.frame-creator::after { content: "👑"; position: absolute; top: -16px; left: 50%; transform: translateX(-50%) rotate(-8deg); font-size: 18px; filter: drop-shadow(0 2px 3px rgba(0,0,0,.5)); pointer-events: none; }
    @keyframes cr-frame { 50% { box-shadow: 0 0 0 3px #3d2408, 0 0 0 7px #ffd77a33, 0 0 40px #ffcf6bff; } }
    body.is-creator #petStageBtn .sprite, body.is-creator .pet-card.companion .sprite { filter: drop-shadow(0 0 10px rgba(255,205,100,.85)) drop-shadow(0 0 22px rgba(255,170,60,.45)); }
    .sprite.px-kitsune_celestial em { filter: sepia(.85) saturate(2.6) hue-rotate(-12deg) brightness(1.12); }
    .event-card { display: flex; align-items: center; gap: 12px; padding: 12px 16px; margin: 12px 0; border-color: rgba(243,195,90,.5); }
    .event-card b { color: var(--gold); display: block; }
    .event-card small { color: var(--muted); }
    .event-card .ev-ico { font-size: 28px; animation: evo-pulse 1.6s ease-in-out infinite; border-radius: 50%; }
    #creatorDialog h3 { margin: 18px 0 8px; }
    #creatorDialog .cr-row { display: flex; justify-content: space-between; gap: 8px; align-items: center; padding: 9px 0; border-bottom: 1px solid var(--line); font-size: 14px; }
    #creatorDialog .cr-row small { color: var(--muted); display: block; }
    #creatorDialog .cr-row:last-child { border-bottom: 0; }
    #creatorDialog .cr-actions { display: flex; flex-wrap: wrap; gap: 8px; }
    #creatorDialog .cr-fb { padding: 10px 12px; margin: 8px 0; border-radius: 12px; background: rgba(255,255,255,.04); border: 1px solid var(--line); font-size: 14px; }
    #creatorDialog .cr-fb small { color: var(--muted); display: block; margin-bottom: 4px; }
    .row-btn.creator-row span { color: var(--gold); }
  </style>`);

  /* ---------- Insignia ✦ en los nombres de otros (rankings, duelos, amistades) ---------- */
  let badgeTimer = null;
  function paintBadges(root = document.body) {
    if (!creators.length) return;
    const names = creators.map((c) => c.username).filter(Boolean).map((n) => "@" + n);
    if (!names.length) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const hits = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const t = n.nodeValue;
      if (!t || !t.includes("@")) continue;
      const p = n.parentElement;
      if (!p || p.closest("input,textarea,script,style,.creator-badge") || p.querySelector(".creator-badge")) continue;
      if (names.some((nm) => t.trim() === nm || t.includes(nm + " ") || t.endsWith(nm))) hits.push(p);
    }
    hits.forEach((p) => p.insertAdjacentHTML("beforeend", '<span class="creator-badge" title="Creador de Ritual">✦ CREADOR</span>'));
  }
  new MutationObserver(() => { clearTimeout(badgeTimer); badgeTimer = setTimeout(() => paintBadges(), 120); })
    .observe(document.body, { childList: true, subtree: true });

  // Ficha pública: si es el creador, se nota.
  if (typeof window.openFriendProfile === "function") {
    const baseOpen = window.openFriendProfile;
    window.openFriendProfile = async function (id) {
      const r = await baseOpen.apply(this, arguments);
      if (creators.some((c) => c.user_id === id)) {
        const sub = document.querySelector("#friendProfileContent .profile-hero .sub");
        if (sub && !sub.querySelector(".creator-badge")) sub.insertAdjacentHTML("afterbegin", '<span class="creator-badge" style="margin:0 6px 0 0">✦ Creador de Ritual</span>');
      }
      return r;
    };
  }

  /* ---------- Lo propio del creador ---------- */
  function setupCreator() {
    document.body.classList.add("is-creator");
    if (!SPECIAL_TITLES.some((t) => t.name === CREATOR_TITLE))
      SPECIAL_TITLES.unshift({ name: CREATOR_TITLE, price: 0, req: "Solo para el creador de Ritual", check: () => isCreator });
    if (!AVATAR_FRAMES.some((f) => f.name === CREATOR_FRAME))
      AVATAR_FRAMES.push({ name: CREATOR_FRAME, rank: "✦", price: 0, req: "Solo para el creador de Ritual", hint: "", check: () => isCreator, style: "frame-creator" });
    const s = state, ps = s.petSystem;
    let changed = false;
    const add = (list, v) => { if (!list.includes(v)) { list.push(v); changed = true; } };
    add(s.purchasedTitles, CREATOR_TITLE);
    add(s.purchasedFrames, CREATOR_FRAME);
    add(s.profile.cosmeticsOwned, "bg-creator");
    add(s.profile.cosmeticsOwned, "bn-creator");
    s.qualifiedTitles[CREATOR_TITLE] = true;
    // La primera vez se equipa todo; después, el creador elige.
    if (!s.creatorSetup) {
      s.creatorSetup = 1;
      s.equippedTitles = [CREATOR_TITLE, ...s.equippedTitles.filter((t) => t !== CREATOR_TITLE)].slice(0, s.extraTitleSlot ? 3 : 2);
      s.equippedFrame = CREATOR_FRAME;
      s.profile.background = "bg-creator";
      s.profile.banner = "bn-creator";
      changed = true;
      setTimeout(() => toast("✦ Bienvenido, creador: tienes título, marco, fondo, mascota y tu panel", "👑"), 1200);
    }
    if (!s.creatorPet) {
      s.creatorPet = 1;
      if (!ps.pets.some((p) => p.species === PET_ID)) {
        const pet = { id: "pet-creator-" + Date.now(), species: PET_ID, rarity: "mitico", number: ps.pets.length + 1, bornAt: dayKey(), growth: 0, stage: 4 };
        ps.pets.push(pet);
        ps.companionId = pet.id;
        logEvent("La Kitsune Celestial llegó para acompañar al creador", "pet-hatch");
      }
      changed = true;
    }
    if (!$c("openCreator")) {
      $c("openAccount")?.insertAdjacentHTML("beforebegin", '<button type="button" class="row-btn creator-row" id="openCreator"><span>👑 Panel del creador</span><small>Estadísticas, regalos y eventos</small></button>');
      $c("openCreator")?.addEventListener("click", openPanel);
    }
    if (changed) { save(); render(); if (typeof syncPublicProfile === "function") syncPublicProfile(); }
  }

  function paintOwn() {
    // Título dorado y la insignia junto al nombre en la pantalla Aventurero.
    document.querySelectorAll("#equippedTitles .title-chip").forEach((el) => el.classList.toggle("creator-title", el.textContent.includes(CREATOR_TITLE)));
    const hn = $c("heroName");
    if (hn && isCreator && !hn.querySelector(".creator-badge")) hn.insertAdjacentHTML("beforeend", '<span class="creator-badge">✦ CREADOR</span>');
    const av = $c("openProfile");
    if (av) av.classList.toggle("frame-creator", state.equippedFrame === CREATOR_FRAME && isCreator);
    paintEventCard();
  }

  /* ---------- Eventos: XP doble ---------- */
  const xp2 = () => events.some((e) => e.kind === "xp2" && new Date(e.ends_at) > new Date());
  const baseGain = window.gainXp;
  window.gainXp = function (n, srcEl) {
    return baseGain.call(this, n > 0 && xp2() ? n * 2 : n, srcEl);
  };
  function paintEventCard() {
    const ev = events.find((e) => e.kind === "xp2" && new Date(e.ends_at) > new Date());
    let card = $c("eventCard");
    if (!ev) { if (card) card.hidden = true; return; }
    if (!card) {
      ($c("chestCard") || $c("questCard"))?.insertAdjacentHTML("beforebegin", '<div class="event-card glass" id="eventCard"><span class="ev-ico">⚡</span><div><b id="eventTitle"></b><small id="eventText"></small></div></div>');
      card = $c("eventCard");
      if (!card) return;
    }
    card.hidden = false;
    const end = new Date(ev.ends_at);
    const hrs = Math.max(1, Math.round((end - new Date()) / 36e5));
    $c("eventTitle").textContent = ev.title || "¡XP doble!";
    $c("eventText").textContent = `Todo lo que completes da el doble de XP · quedan ${hrs >= 48 ? Math.round(hrs / 24) + " días" : hrs + " h"}`;
  }

  /* ---------- Regalos ---------- */
  const RNAME = (r) => RARITY[r]?.name.toLowerCase() || r;
  function applyGifts(list) {
    if (!list?.length) return;
    const ps = state.petSystem, lines = [];
    list.forEach((g) => {
      if (g.kind === "chest" && RARITY[g.value]) {
        (ps.chests = ps.chests || []).push({ id: "chest-gift-" + g.id, kind: "premio", look: g.value });
        lines.push(`🎁 Un cofre ${RNAME(g.value)}`);
      } else if (g.kind === "coins" && g.amount > 0) {
        state.coins += g.amount;
        logEvent(`Regalo del creador: +${g.amount} monedas`, "coins", 0, g.amount);
        lines.push(`🪙 ${g.amount} monedas`);
      } else if (g.kind === "title" && g.value) {
        if (!state.purchasedTitles.includes(g.value)) state.purchasedTitles.push(g.value);
        lines.push(`🏷️ El título «${g.value}»`);
      }
      if (g.kind !== "coins") logEvent(`Regalo del creador: ${lines[lines.length - 1]}`, "gift");
    });
    save(); render();
    const msg = list.map((g) => g.message).filter(Boolean)[0];
    $c("noticeTitle").textContent = "🎁 ¡Regalo del creador!";
    $c("noticeText").textContent = (msg ? `«${msg}»\n\n` : "") + "Recibiste:\n" + lines.join("\n") + (lines.some((l) => l.includes("cofre")) ? "\n\nÁbrelo desde Hoy." : "");
    $c("noticeText").style.whiteSpace = "pre-line";
    $c("noticeActions").innerHTML = '<button type="button" class="btn" data-close>¡Gracias!</button>';
    openSheet("noticeDialog");
    FX.feedback("levelup"); FX.confetti(120);
  }

  /* ---------- Conexión con el servidor ---------- */
  let cloudBusy = 0;
  if (typeof window.loadCloudChoice === "function") {
    const baseLoad = window.loadCloudChoice;
    window.loadCloudChoice = async function () { cloudBusy++; try { return await baseLoad.apply(this, arguments); } finally { cloudBusy--; } };
  }
  async function refresh(full) {
    const c = client(), u = user();
    if (!c) return;
    try {
      const ev = await c.rpc("active_ritual_events");
      if (!ev.error) { events = ev.data || []; paintEventCard(); }
      if (!u) return;
      if (full) {
        const [ad, cr] = await Promise.all([c.rpc("is_ritual_admin"), c.rpc("ritual_creators")]);
        creators = cr.data || [];
        isCreator = ad.data === true;
        if (isCreator) setupCreator(); else document.body.classList.remove("is-creator");
        paintOwn(); paintBadges();
      }
      // Los regalos se reclaman solo cuando el progreso de la nube ya se cargó, para no perderlos.
      if (!cloudBusy && !ui.awaitingSyncChoice) {
        const g = await c.rpc("claim_ritual_gifts");
        if (!g.error) applyGifts(g.data);
      }
    } catch (_) { /* sin conexión: se reintenta luego */ }
  }
  function tick() {
    const u = user();
    const id = u?.id || null;
    if (id !== checkedFor) {
      checkedFor = id;
      if (!id) { isCreator = false; document.body.classList.remove("is-creator"); }
      setTimeout(() => refresh(true), id ? 4000 : 0);
    }
  }
  setInterval(tick, 2000);
  setInterval(() => refresh(false), 5 * 60 * 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(false); });
  tick();

  const baseRender = window.render;
  window.render = function () {
    const r = baseRender.apply(this, arguments);
    try { paintOwn(); } catch (_) { /* no romper la app */ }
    return r;
  };

  /* ---------- Panel del creador ---------- */
  document.body.insertAdjacentHTML("beforeend", `
  <dialog id="creatorDialog" class="sheet">
    <div class="sheet-handle"></div>
    <h2>👑 Panel del creador</h2>
    <div class="segmented small" id="creatorTabs"><span class="seg-pill" aria-hidden="true"></span>
      <button type="button" data-cr-tab="stats">Resumen</button><button type="button" data-cr-tab="gift">Regalar</button>
      <button type="button" data-cr-tab="events">Eventos</button><button type="button" data-cr-tab="fb">Opiniones</button></div>
    <div id="creatorContent"><p class="sub">Cargando…</p></div>
    <div class="actions"><button type="button" class="ghost" data-close>Cerrar</button></div>
  </dialog>`);
  let tab = "stats";
  $c("creatorTabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-cr-tab]");
    if (!b) return;
    tab = b.dataset.crTab; paintPanel(); FX.feedback("tick");
  });
  async function openPanel() {
    if (!isCreator) return;
    if (typeof closeSheet === "function") closeSheet("settingsDialog");
    openSheet("creatorDialog");
    paintPanel();
    await loadStats();
  }
  async function loadStats() {
    const r = await client().rpc("admin_ritual_stats");
    if (r.error) { $c("creatorContent").innerHTML = `<p class="sub">No se pudo cargar: ${safe(r.error.message)}</p>`; return; }
    lastStats = r.data; paintPanel();
  }
  const ago = (iso) => {
    if (!iso) return "nunca";
    const m = Math.round((Date.now() - new Date(iso)) / 60000);
    return m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} d`;
  };
  function paintPanel() {
    setSegment("creatorTabs", "crTab", tab);
    const box = $c("creatorContent"), s = lastStats;
    if (!s) { box.innerHTML = '<p class="sub">Cargando…</p>'; return; }
    if (tab === "stats") {
      const tiles = [["👥", s.users, "usuarios"], ["🔥", s.active_today, "activos hoy"], ["📅", s.active_7d, "activos 7 días"], ["✅", s.goal_today, "meta cumplida hoy"], ["💬", s.feedback_new, "opiniones nuevas"], ["🐞", s.errors_7d, "errores 7 días"]];
      const sp = Object.entries(s.species || {}).sort((a, b) => b[1] - a[1]);
      box.innerHTML = `<div class="mini-stats" style="grid-template-columns:repeat(3,minmax(0,1fr))">${tiles.map(([i, n, l]) => `<div class="mini-stat"><b>${i} ${n ?? 0}</b>${l}</div>`).join("")}</div>
        <h3>Jugadores</h3>${(s.players || []).map((p) => `<div class="cr-row"><div><b>${safe(p.name)}</b><small>${p.xp} XP · racha ${p.streak} · 🐾 ${p.pets} · 🥚 ${p.eggs} · ${ago(p.seen)}</small></div></div>`).join("")}
        <h3>Mascotas en juego</h3><p class="sub">${sp.length ? sp.map(([id, n]) => `${SPECIES[id]?.icon || "🐾"} ${safe(SPECIES[id]?.name || id)} ×${n}`).join(" · ") : "Nadie tiene mascotas todavía."}</p>
        <div class="actions"><button type="button" class="ghost sm" id="crReload">↻ Actualizar</button></div>`;
      $c("crReload").onclick = loadStats;
    } else if (tab === "gift") {
      box.innerHTML = `<p class="sub">Le llega a la persona la próxima vez que abra Ritual, con tu mensaje. Un regalo para todos dura 14 días.</p>
        <label class="field">Para<select id="crTo"><option value="">🌍 Todos los jugadores</option>${(s.players || []).filter((p) => !p.creator).map((p) => `<option value="${safe(p.user_id)}">${safe(p.name)}</option>`).join("")}</select></label>
        <label class="field">Regalo<select id="crKind"><option value="chest">🎁 Cofre</option><option value="coins">🪙 Monedas</option><option value="title">🏷️ Título personalizado</option></select></label>
        <label class="field" id="crChestWrap">Rareza del cofre<select id="crChest">${RARITY_ORDER.map((r) => `<option value="${r}">${RARITY[r].name}</option>`).join("")}</select></label>
        <label class="field" id="crCoinsWrap" hidden>Cantidad (1–1000)<input id="crCoins" type="number" min="1" max="1000" value="20" inputmode="numeric"></label>
        <label class="field" id="crTitleWrap" hidden>Título (2–40 letras)<input id="crTitle" maxlength="40" placeholder="Ej. Primer tester"></label>
        <label class="field">Mensaje (opcional)<input id="crMsg" maxlength="140" placeholder="Ej. ¡Gracias por probar Ritual!"></label>
        <div class="actions"><button type="button" class="btn" id="crSend">Enviar regalo</button></div>
        ${(s.gifts || []).length ? `<h3>Últimos regalos</h3>${s.gifts.map((g) => `<div class="cr-row"><div><b>${g.kind === "chest" ? `🎁 Cofre ${safe(RNAME(g.value))}` : g.kind === "coins" ? `🪙 ${g.amount} monedas` : `🏷️ «${safe(g.value)}»`}</b><small>Para ${safe(g.to)} · ${ago(g.at)}</small></div><small>${g.claims} ${g.claims === 1 ? "lo recibió" : "lo recibieron"}</small></div>`).join("")}` : ""}`;
      const kindSel = $c("crKind");
      kindSel.onchange = () => { $c("crChestWrap").hidden = kindSel.value !== "chest"; $c("crCoinsWrap").hidden = kindSel.value !== "coins"; $c("crTitleWrap").hidden = kindSel.value !== "title"; };
      $c("crSend").onclick = async () => {
        const k = kindSel.value, to = $c("crTo").value || null;
        const value = k === "chest" ? $c("crChest").value : k === "title" ? $c("crTitle").value.trim() : null;
        const amount = k === "coins" ? parseInt($c("crCoins").value, 10) || 0 : 0;
        if (k === "title" && value.length < 2) return toast("Escribe el título (2 a 40 letras)", "⚠️");
        if (k === "coins" && (amount < 1 || amount > 1000)) return toast("Monedas entre 1 y 1000", "⚠️");
        $c("crSend").disabled = true;
        const r = await client().rpc("admin_send_ritual_gift", { p_target: to, p_kind: k, p_value: value, p_amount: amount, p_message: $c("crMsg").value });
        $c("crSend").disabled = false;
        if (r.error) return toast("No se pudo enviar: " + r.error.message, "⚠️");
        toast(to ? "Regalo enviado" : "Regalo enviado a todos", "🎁"); FX.feedback("complete");
        loadStats();
      };
    } else if (tab === "events") {
      const act = s.events || [];
      box.innerHTML = `<p class="sub">Mientras dure, todos ganan el doble de XP y ven un aviso en Hoy.</p>
        ${act.length ? act.map((e) => `<div class="cr-row"><div><b>⚡ ${safe(e.title || "XP doble")}</b><small>Termina ${new Date(e.ends_at).toLocaleString("es-CL", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</small></div><button type="button" class="ghost sm" data-cr-end="${e.id}">Terminar</button></div>`).join("") : '<p class="sub">No hay eventos activos.</p>'}
        <label class="field">Nombre del evento<input id="crEvTitle" maxlength="60" value="¡XP doble!" placeholder="Ej. Fin de semana de XP doble"></label>
        <div class="cr-actions"><button type="button" class="btn sm" data-cr-ev="24">⚡ 24 horas</button><button type="button" class="btn sm" data-cr-ev="48">⚡ 48 horas</button><button type="button" class="btn sm" data-cr-ev="72">⚡ 3 días</button><button type="button" class="btn sm" data-cr-ev="168">⚡ 1 semana</button></div>`;
      box.querySelectorAll("[data-cr-ev]").forEach((b) => (b.onclick = async () => {
        const r = await client().rpc("admin_start_ritual_event", { p_kind: "xp2", p_hours: +b.dataset.crEv, p_title: $c("crEvTitle").value });
        if (r.error) return toast("No se pudo crear: " + r.error.message, "⚠️");
        toast("Evento de XP doble activado", "⚡"); FX.feedback("levelup");
        await loadStats(); refresh(false);
      }));
      box.querySelectorAll("[data-cr-end]").forEach((b) => (b.onclick = async () => {
        const r = await client().rpc("admin_end_ritual_event", { p_id: +b.dataset.crEnd });
        if (r.error) return toast("No se pudo terminar: " + r.error.message, "⚠️");
        toast("Evento terminado", "⏹️");
        await loadStats(); refresh(false);
      }));
    } else {
      const fb = s.feedback || [];
      box.innerHTML = fb.length ? fb.map((f) => `<div class="cr-fb"><small>${f.kind === "bug" ? "🐞" : "💡"} ${safe(f.who)} · ${ago(f.at)}</small>${safe(f.message)}</div>`).join("") : '<p class="sub">Aún no hay opiniones.</p>';
    }
  }

  render();
})();
