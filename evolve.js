/* =========================================================
   Ritual — evolución de mascotas en 8 etapas
   1 Huevo · 2 Grietas · 3 A punto de nacer · 4 Eclosión
   5 Bebé · 6 Joven · 7 Despertar · 8 Forma final
   · El huevo avanza con la incubación y la mascota con sus días
     de crecimiento, pero NUNCA cambia sola: cuando llega al tope
     aparece el botón «Evolucionar ✨» (o «Eclosionar 🐣») y al
     tocarlo se ve la animación de evolución.
   · Cada especie con hoja pixel art (SPECIES[id].px, en pet/<id>.webp)
     tiene 8 bucles + 7 transiciones de 8 cuadros de 64×64.
   · Cofre de bienvenida: se borran las mascotas y huevos que
     había (una sola vez, welcomeV) y cada jugador recibe un cofre
     que da el huevo de una mascota al azar de cualquier rareza.
   Carga después de app.js y pets.js y reemplaza sus funciones
   de mascotas.
   ========================================================= */
(() => {
  const WELCOME_V = 1;
  const NAMES = ["Huevo", "Grietas", "A punto de nacer", "Eclosión", "Bebé", "Joven", "Despertar", "Forma final"];
  const SHEETS = Object.fromEntries(Object.entries(SPECIES).filter(([, sp]) => sp.px).map(([id, sp]) => [id, sp.px]));
  const hasPx = (x) => !!SHEETS[speciesId(x)];
  const $e = (id) => document.getElementById(id);

  /* ---------- Colección ---------- */
  // Mascotas planeadas por rareza (37 en total); las que aún no tienen dibujo salen como «Pronto».
  const TOTALS = { comun: 12, raro: 9, epico: 7, legendario: 5, mitico: 4 };
  const TOTAL_ALL = Object.values(TOTALS).reduce((a, b) => a + b, 0);
  const FEM = { comun: "común", raro: "rara", epico: "épica", legendario: "legendaria", mitico: "mítica" };
  const PLURAL = { comun: "Comunes", raro: "Raras", epico: "Épicas", legendario: "Legendarias", mitico: "Míticas" };
  const REWARDS = {
    comun: { title: "Cuidador de Mascotas", chest: "raro" },
    raro: { title: "Domador de Bestias", chest: "epico" },
    epico: { title: "Señor de lo Épico", chest: "legendario" },
    legendario: { title: "Leyenda Viviente", chest: "mitico" },
    mitico: { title: "Guardián Mítico", chest: null },
  };
  const ALL_TITLE = "Maestro de Bestias";
  const collectedIn = (s, r) => Object.keys(s.petSystem?.collected || {}).filter((id) => SPECIES[id]?.rarity === r && !SPECIES[id].exclusive).length;
  const collectedAll = (s) => Object.keys(s.petSystem?.collected || {}).filter((id) => SPECIES[id] && !SPECIES[id].exclusive).length;
  // Títulos del álbum (gratis al completar cada rareza), en la tienda de títulos junto a los demás.
  if (typeof SPECIAL_TITLES !== "undefined" && !SPECIAL_TITLES.some((t) => t.name === ALL_TITLE)) {
    Object.entries(REWARDS).forEach(([r, w]) => SPECIAL_TITLES.push({ name: w.title, price: 0, req: `Reunir las ${TOTALS[r]} mascotas ${PLURAL[r].toLowerCase()} del álbum`, check: (s) => collectedIn(s, r) >= TOTALS[r] }));
    SPECIAL_TITLES.push({ name: ALL_TITLE, price: 0, req: `Reunir las ${TOTAL_ALL} mascotas del álbum`, check: (s) => collectedAll(s) >= TOTAL_ALL });
  }
  // Al completar una rareza: un cofre de la rareza siguiente (una sola vez).
  function grantCollectionRewards(ps) {
    ps.collectionRewards = ps.collectionRewards || {};
    let any = false;
    RARITY_ORDER.forEach((r) => {
      if (ps.collectionRewards[r] || collectedIn(state, r) < TOTALS[r]) return;
      ps.collectionRewards[r] = true; any = true;
      const w = REWARDS[r];
      if (w.chest) (ps.chests = ps.chests || []).push({ id: "chest-album-" + r, kind: "premio", look: w.chest });
      setTimeout(() => toast(`¡Completaste las mascotas ${PLURAL[r].toLowerCase()}! Título «${w.title}»${w.chest ? ` y un cofre ${RARITY[w.chest].name.toLowerCase()}` : ""}.`, "🏆"), 1800);
    });
    return any;
  }

  /* ---------- Etapas ---------- */
  // Etapa a la que PUEDE llegar (según incubación o días de crecimiento).
  function eggTarget(e) {
    const g = eggGoal(e), pr = e.progress || 0;
    if (pr >= g) return 4;
    return Math.min(3, 1 + Math.floor((pr / g) * 3));
  }
  function petTarget(p) {
    const g = p.growth || 0;
    let st = 4;
    for (let i = 1; i < GROWTH.length; i++) if (g >= GROWTH[i]) st = 4 + i;
    return Math.min(8, st);
  }
  // Etapa que se ve (solo sube al tocar el botón).
  const eggStage = (e) => Math.max(1, Math.min(3, e.stage || 1));
  const petStage = (p) => Math.max(4, Math.min(8, p.stage || 4));
  const eggReady = (e) => eggTarget(e) > eggStage(e);
  const petReady = (p) => petTarget(p) > petStage(p);

  // Primera vez: lo que ya tenías queda en la etapa que le corresponde.
  // También corre en cada render, por si el progreso llega de la nube sin etapas.
  function migrate() {
    const ps = typeof state !== "undefined" && state.petSystem;
    if (!ps) return false;
    let changed = false;
    // Una sola vez por jugador: borrar mascotas y huevos y entregar el cofre de bienvenida.
    if (ps.welcomeV !== WELCOME_V) {
      ps.pets = []; ps.eggs = []; ps.activeEggIds = []; ps.companionId = "";
      ps.chests = [{ id: "chest-bienvenida", kind: "bienvenida", look: "comun" }];
      ps.welcomeV = WELCOME_V; changed = true;
      setTimeout(() => toast("¡Tienes un cofre de mascota de regalo! Ábrelo para ver qué te sale.", "🎁"), 1500);
    }
    // app.js agrega un huevo de Brotín cuando no hay ninguno: con un cofre pendiente, no corresponde.
    if ((ps.chests || []).length && ps.eggs.some((e) => e.id === "egg-initial")) {
      ps.eggs = ps.eggs.filter((e) => e.id !== "egg-initial");
      ps.activeEggIds = ps.activeEggIds.filter((id) => id !== "egg-initial"); changed = true;
    }
    // Álbum: toda especie que hayas tenido (huevo o mascota) queda registrada.
    ps.collected = ps.collected || {};
    [...ps.eggs, ...ps.pets].forEach((x) => { if (SPECIES[x.species] && !ps.collected[x.species]) { ps.collected[x.species] = true; changed = true; } });
    if (grantCollectionRewards(ps)) changed = true;
    ps.eggs.forEach((e) => { if (!e.stage) { e.stage = Math.min(3, eggTarget(e)); changed = true; } });
    ps.pets.forEach((p) => { if (!p.stage) { p.stage = petTarget(p); changed = true; } });
    return changed;
  }

  /* ---------- Cuadros (para las hojas antiguas y los textos) ---------- */
  window.eggFrame = function (e) {
    const st = eggStage(e), g = eggGoal(e);
    const f = Math.max(0, Math.min(st / 3 - 0.0001, (e.progress || 0) / g));
    const idx = Math.floor(f * 32);
    return { row: Math.floor(idx / 8), col: idx % 8, stage: st, stageName: NAMES[st - 1], p: (st - 1) / 2, ready: eggReady(e) };
  };
  window.petFrame = function (p) {
    const st = petStage(p), g = p.growth || 0;
    const lo = GROWTH[st - 4], hi = st >= 8 ? null : GROWTH[st - 3];
    const frac = hi ? Math.max(0, Math.min(1, (g - lo) / (hi - lo))) : 1;
    const col = st === 4 ? 0 : Math.min(7, Math.floor(frac * 8));
    return { row: 4 + Math.max(0, st - 5), col, stage: Math.max(0, st - 5), stageName: NAMES[st - 1], p: frac, next: hi, lo, hi: hi ?? lo, ready: petReady(p), etapa: st, frac };
  };

  /* ---------- Sprite ---------- */
  const css = document.createElement("style");
  css.textContent = Object.entries(SHEETS).map(([id, url]) => `.sprite.px-${id} em { background-image: url("${url}"); }`).join("\n") + `
    .sprite.px i { background: none !important; }
    .sprite.px em { position: absolute; inset: 0; background-repeat: no-repeat; image-rendering: pixelated;
      background-size: calc(var(--sz) * 8) calc(var(--sz) * 15); background-position: 0 calc(var(--row) * var(--sz) * -1);
      animation: px-run 1.12s steps(8) infinite; }
    .sprite.px.once em { animation: px-run var(--dur, 1.4s) steps(8) 1 forwards; }
    @keyframes px-run { from { background-position-x: 0; } to { background-position-x: calc(var(--sz) * -8); } }
    @media (prefers-reduced-motion: reduce) { .sprite.px em { animation: none; } }
    .evo-btn { margin-top: 10px; width: 100%; animation: evo-pulse 1.6s ease-in-out infinite; }
    @keyframes evo-pulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(243,199,127,.55); } 50% { box-shadow: 0 0 18px 4px rgba(243,199,127,.45); } }
    .tag.evo { color: #1d1208; background: var(--gold); border-color: var(--gold); }
    #evolveDialog .reveal-obj { height: 210px; position: relative; }
    #evolveDialog .evo-flash { position: absolute; inset: 0; border-radius: 50%; background: radial-gradient(circle, rgba(255,255,255,.95), rgba(255,255,255,0) 65%); opacity: 0; pointer-events: none; }
    #evolveDialog .evo-flash.go { animation: evo-flash 0.9s ease-out; }
    @keyframes evo-flash { 0% { opacity: 0; transform: scale(.4); } 35% { opacity: 1; transform: scale(1.15); } 100% { opacity: 0; transform: scale(1.6); } }
    #evolveDialog .evo-stage { font: 800 22px/1.2 var(--display); min-height: 26px; color: var(--gold); text-shadow: 0 0 16px currentColor; }
  `;
  document.head.appendChild(css);

  // row: 0-7 bucle de la etapa 1-8; 8-14 transición de la etapa 1→2 … 7→8.
  function pxHtml(x, size, row, once) {
    const sp = speciesOf(x);
    return `<span class="sprite px px-${speciesId(x)} ${once ? "once" : ""}" aria-hidden="true" style="--sz:${size}px;--row:${row};--aura:${sp.aura};--p:.6"><i></i><em></em></span>`;
  }
  const baseSprite = window.spriteHtml;
  window.spriteHtml = function (x, size, isEgg) {
    if (!hasPx(x)) return baseSprite(x, size, isEgg);
    const st = isEgg ? (x.stage ? eggStage(x) : 1) : petStage(x);
    return pxHtml(x, size, st - 1, false);
  };

  /* ---------- Avance: ya no evoluciona solo ---------- */
  window.progressActiveEggs = function (n = 1) {
    const ps = state.petSystem;
    ps.eggs.filter((e) => ps.activeEggIds.includes(e.id)).forEach((e) => {
      const was = eggReady(e);
      e.stage = eggStage(e);
      e.progress = Math.min(eggGoal(e), (e.progress || 0) + n);
      if (!was && eggReady(e)) {
        const sp = speciesOf(e);
        setTimeout(() => toast(eggTarget(e) === 4 ? `¡El huevo de ${sp.name} está listo para eclosionar!` : `El huevo de ${sp.name} puede evolucionar`, "✨"), 1200);
      }
    });
    if (!ps.activeEggIds.length && ps.eggs.length) ps.activeEggIds = [ps.eggs[0].id];
    if ($e("petsDialog").open) renderPets();
  };
  window.growPets = function (n = 1) {
    state.petSystem.pets.forEach((d) => {
      const was = petReady(d);
      d.stage = petStage(d);
      d.growth = Math.min(PET_MAX, (d.growth || 0) + n);
      if (!was && petReady(d)) setTimeout(() => toast(`¡${speciesOf(d).name} puede evolucionar!`, "✨"), 1600);
    });
  };

  /* ---------- Evolucionar ---------- */
  document.body.insertAdjacentHTML("beforeend", `
  <dialog id="evolveDialog" class="sheet center reveal">
    <div class="reveal-glow" aria-hidden="true"></div>
    <h2 id="evolveTitle">¡Está evolucionando!</h2>
    <div class="reveal-obj" id="evolveObj"></div>
    <div class="evo-stage" id="evolveStage"></div>
    <p class="sub" id="evolveText"></p>
    <div class="actions"><button type="button" class="btn" id="evolveBtn" disabled>…</button></div>
  </dialog>`);
  $e("evolveBtn").addEventListener("click", () => closeSheet("evolveDialog"));

  let busy = false;
  function playEvolution(x, from, to, done) {
    busy = true;
    const sp = speciesOf(x), r = rarityOf(x);
    const d = $e("evolveDialog"), obj = $e("evolveObj");
    d.className = `sheet center reveal ${r.cls}`;
    $e("evolveTitle").textContent = from === 3 ? "¡Está eclosionando!" : "¡Está evolucionando!";
    $e("evolveStage").textContent = "";
    $e("evolveText").textContent = `${sp.name} · ${NAMES[from - 1]}`;
    $e("evolveBtn").disabled = true; $e("evolveBtn").textContent = "…";
    const size = 192;
    const px = hasPx(x);
    obj.innerHTML = (px ? pxHtml(x, size, from - 1, false) : baseSprite(x, 150, from <= 3)) + '<div class="evo-flash"></div>';
    openSheet("evolveDialog");
    FX.feedback("chest");
    const finish = () => {
      done();
      obj.innerHTML = (px ? pxHtml(x, size, to - 1, false) : spriteHtml(x, 150, to <= 3)) + '<div class="evo-flash go"></div>';
      $e("evolveTitle").textContent = to === 4 ? `¡Nació ${sp.name}!` : `¡${sp.name} evolucionó!`;
      $e("evolveStage").textContent = `Etapa ${to} de 8 · ${NAMES[to - 1]}`;
      $e("evolveText").textContent = to === 8 ? "¡Alcanzó su forma final!" : "Sigue cumpliendo tu meta diaria para que siga creciendo.";
      $e("evolveBtn").disabled = false; $e("evolveBtn").textContent = "¡Genial!";
      FX.feedback("levelup");
      FX.confetti(70 + RARITY_ORDER.indexOf(x.rarity) * 25);
      const o = obj.getBoundingClientRect();
      FX.burst(o.left + o.width / 2, o.top + o.height / 2, 30);
      busy = false;
    };
    // 0,7 s mostrando la etapa actual → destello + transición → nueva etapa.
    setTimeout(() => {
      obj.querySelector(".evo-flash").classList.add("go");
      if (!px) { setTimeout(finish, 450); return; }
      obj.innerHTML = pxHtml(x, size, 8 + (from - 1), true) + '<div class="evo-flash"></div>';
      const em = obj.querySelector("em");
      let ended = false;
      const end = () => { if (ended) return; ended = true; finish(); };
      em.addEventListener("animationend", end, { once: true });
      setTimeout(end, 2000); // por si el teléfono no reproduce animaciones
    }, 700);
  }

  function evolveEgg(id) {
    const ps = state.petSystem;
    const e = ps.eggs.find((x) => x.id === id);
    if (!e || busy || !eggReady(e)) return;
    const from = eggStage(e);
    if (from < 3) {
      playEvolution(e, from, from + 1, () => {
        e.stage = from + 1;
        logEvent(`El huevo de ${speciesOf(e).name} avanzó a: ${NAMES[from]}`, "pet-evolve");
        save(); render(); if ($e("petsDialog").open) renderPets();
      });
      return;
    }
    // 3 → 4: eclosiona y se convierte en mascota.
    const sp = speciesOf(e);
    const pet = { id: "pet-" + Date.now() + "-" + Math.random().toString(16).slice(2, 6), species: speciesId(e), rarity: sp.rarity, number: ps.pets.length + 1, bornAt: dayKey(), growth: 0, stage: 4 };
    playEvolution(e, 3, 4, () => {
      ps.eggs = ps.eggs.filter((x) => x.id !== e.id);
      ps.activeEggIds = ps.activeEggIds.filter((x) => x !== e.id);
      if (!ps.activeEggIds.length && ps.eggs.length) ps.activeEggIds = [ps.eggs[0].id];
      ps.pets.push(pet);
      if (!companion()) ps.companionId = pet.id;
      logEvent(`Eclosionó ${sp.name} (${rarityOf(e).name})`, "pet-hatch");
      save(); render(); if ($e("petsDialog").open) renderPets();
    });
  }
  function evolvePet(id) {
    const p = state.petSystem.pets.find((x) => x.id === id);
    if (!p || busy || !petReady(p)) return;
    const from = petStage(p);
    playEvolution(p, from, from + 1, () => {
      p.stage = from + 1;
      logEvent(`${speciesOf(p).name} evolucionó a: ${NAMES[from]}`, "pet-evolve");
      save(); render(); if ($e("petsDialog").open) renderPets();
    });
  }
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-evolve]");
    if (ev.target.closest(".chest-open")) { ev.stopPropagation(); openChestDialog(); return; }
    if (!b) return;
    ev.stopPropagation();
    const [kind, id] = b.dataset.evolve.split(":");
    if (kind === "egg") evolveEgg(id); else evolvePet(id);
  }, true);

  const evoBtn = (kind, x) => `<button type="button" class="btn sm evo-btn" data-evolve="${kind}:${safe(x.id)}">${kind === "egg" && eggStage(x) === 3 ? "Eclosionar 🐣" : "Evolucionar ✨"}</button>`;

  /* ---------- Cofres ---------- */
  // Probabilidad de cada rareza en el cofre de bienvenida (%).
  const WELCOME_ODDS = [["comun", 70], ["raro", 20], ["epico", 7], ["legendario", 2.5], ["mitico", 0.5]];
  const speciesIn = (r) => Object.keys(SPECIES).filter((id) => SPECIES[id].rarity === r && SPECIES[id].px && !SPECIES[id].exclusive);
  function owned(id) { const ps = state.petSystem; return ps.pets.some((p) => p.species === id) || ps.eggs.some((e) => e.species === id); }
  function pick(weighted) {
    const total = weighted.reduce((a, [, w]) => a + w, 0);
    let r = Math.random() * total;
    for (const [k, w] of weighted) { if ((r -= w) < 0) return k; }
    return weighted[weighted.length - 1][0];
  }
  // Rareza según sus probabilidades (solo las que tienen mascotas); dentro de ella, las que no tienes valen 10 y las que sí, 1.
  function roll(odds) {
    const r = pick(odds.filter(([k]) => speciesIn(k).length));
    return { rarity: r, species: pick(speciesIn(r).map((id) => [id, owned(id) ? 1 : 10])) };
  }

  document.head.insertAdjacentHTML("beforeend", `<style>
    .chest-px { display: block; width: var(--sz); height: var(--sz); margin: 0 auto; position: relative; }
    .chest-px em { position: absolute; inset: 0; image-rendering: pixelated; background-repeat: no-repeat;
      background-size: calc(var(--sz) * var(--n)) var(--sz); animation: chest-run var(--dur) steps(var(--n)) var(--it) forwards; }
    @keyframes chest-run { from { background-position-x: 0; } to { background-position-x: calc(var(--sz) * var(--n) * -1); } }
    .chest-card { width: 100%; display: flex; align-items: center; gap: 12px; padding: 12px 16px; margin: 12px 0; text-align: left; color: inherit; font: inherit; cursor: pointer; }
    .chest-card .chest-px { margin: 0; }
    .chest-card b { display: block; }
    .chest-card small { color: var(--muted); }
    #chestDialog .reveal-obj { height: 210px; position: relative; display: grid; place-items: center; cursor: pointer; }
  </style>`);
  const chestEl = (look, anim, size) => {
    const open = anim === "abrir";
    return `<span class="chest-px" style="--sz:${size}px;--n:${open ? 16 : 8};--dur:${open ? "1.6s" : "1.1s"};--it:${open ? 1 : "infinite"}"><em style="background-image:url('pet/cofre-${look}-${anim}.png')"></em></span>`;
  };
  document.body.insertAdjacentHTML("beforeend", `
  <dialog id="chestDialog" class="sheet center reveal">
    <div class="reveal-glow" aria-hidden="true"></div>
    <h2 id="chestTitle">🎁 Cofre de bienvenida</h2>
    <div class="reveal-obj" id="chestObj"></div>
    <div class="evo-stage" id="chestStage"></div>
    <p class="sub" id="chestText"></p>
    <div class="actions"><button type="button" class="btn" id="chestBtn">Abrir</button></div>
  </dialog>`);

  let chestBusy = false, chestDone = null;
  const chestName = (ch) => ch.kind === "bienvenida" ? "🎁 Cofre de bienvenida" : `🎁 Cofre ${RARITY[ch.look]?.name.toLowerCase() || ""}`;
  function openChestDialog() {
    const ch = (state.petSystem.chests || [])[0];
    if (!ch) return;
    chestDone = null;
    $e("chestDialog").className = "sheet center reveal";
    $e("chestTitle").textContent = chestName(ch);
    $e("chestObj").innerHTML = chestEl(ch.look, "idle", 192);
    $e("chestStage").textContent = "";
    $e("chestText").textContent = ch.kind === "bienvenida" ? "Dentro está el huevo de una mascota: puede salir común… ¡o hasta mítica! Toca el cofre para abrirlo." : `Dentro está el huevo de una mascota ${FEM[ch.look]}. Toca el cofre para abrirlo.`;
    $e("chestBtn").textContent = "Abrir"; $e("chestBtn").disabled = false;
    openSheet("chestDialog");
  }
  function openChest() {
    const ps = state.petSystem, ch = (ps.chests || [])[0];
    if (!ch || chestBusy) return;
    chestBusy = true; $e("chestBtn").disabled = true;
    const got = roll(ch.kind === "bienvenida" ? WELCOME_ODDS : [[ch.look, 100]]);
    const sp = SPECIES[got.species], r = RARITY[got.rarity];
    const egg = { id: "egg-" + Date.now() + "-" + Math.random().toString(16).slice(2, 6), species: got.species, rarity: got.rarity, goal: r.days, progress: 0, stage: 1, createdAt: dayKey(), source: chestName(ch).replace("🎁 ", "") };
    // Se guarda antes de la animación, para que cerrar la app a medias no pierda el premio.
    ps.chests = ps.chests.slice(1);
    ps.eggs.push(egg);
    if (ps.activeEggIds.length < ps.incubatorSlots) ps.activeEggIds.push(egg.id);
    (ps.collected = ps.collected || {})[got.species] = true;
    logEvent(`Abriste el ${chestName(ch).replace("🎁 ", "").toLowerCase()}: huevo de ${sp.name} (${r.name})`, "chest");
    save();
    FX.feedback("chest");
    $e("chestObj").innerHTML = chestEl(ch.look, "abrir", 192);
    const finish = () => {
      $e("chestDialog").className = `sheet center reveal ${r.cls}`;
      $e("chestTitle").textContent = got.rarity === "comun" ? "¡Te salió un huevo!" : `¡Huevo ${r.name.toLowerCase()}!`;
      $e("chestObj").innerHTML = pxHtml(egg, 176, 0, false) + '<div class="evo-flash go"></div>';
      $e("chestStage").innerHTML = `${rarityTag(egg)} ${safe(sp.name)}`;
      $e("chestText").textContent = `Incúbalo: nace en ${r.days} días con tu meta cumplida. Poder: ${sp.powerText}.`;
      $e("chestBtn").textContent = "¡A incubar!"; $e("chestBtn").disabled = false;
      FX.feedback("levelup");
      FX.confetti(60 + RARITY_ORDER.indexOf(got.rarity) * 40);
      const o = $e("chestObj").getBoundingClientRect();
      FX.burst(o.left + o.width / 2, o.top + o.height / 2, 20 + RARITY_ORDER.indexOf(got.rarity) * 15);
      chestBusy = false; chestDone = true;
      if ((ps.chests || []).length) $e("chestBtn").textContent = "¡A incubar! (te queda otro cofre)";
      render(); if ($e("petsDialog").open) renderPets();
    };
    setTimeout(finish, 1700);
  }
  $e("chestObj").addEventListener("click", () => { if (!chestDone) openChest(); });
  $e("chestBtn").addEventListener("click", () => { if (chestDone) closeSheet("chestDialog"); else openChest(); });

  // Huevos de rachas, logros, duelos, tienda y cofre semanal: la mascota también sale al azar dentro de su rareza.
  const baseGive = window.giveEgg;
  window.giveEgg = function (rarity, reason, silent) {
    const egg = baseGive(rarity, reason, true);
    const ps = state.petSystem, pool = speciesIn(egg.rarity);
    const have = (id) => ps.pets.some((p) => p.species === id) || ps.eggs.some((e) => e !== egg && e.species === id);
    if (pool.length) egg.species = pick(pool.map((id) => [id, have(id) ? 1 : 10]));
    egg.stage = 1;
    (ps.collected = ps.collected || {})[egg.species] = true;
    if (!silent) queueReveal({ kind: "egg", rarity: egg.rarity, reason, species: egg.species });
    return egg;
  };
  // El aviso de huevo nuevo de app.js nombra la mascota fija de cada rareza: se le muestra la que salió.
  const baseShow = window.showNextReveal;
  window.showNextReveal = function () {
    const item = typeof revealQueue !== "undefined" ? revealQueue[0] : null;
    if (!item?.species) return baseShow.apply(this, arguments);
    const prev = SPECIES_BY_RARITY[item.rarity];
    SPECIES_BY_RARITY[item.rarity] = item.species;
    try { return baseShow.apply(this, arguments); } finally { SPECIES_BY_RARITY[item.rarity] = prev; }
  };

  // Aviso en Hoy mientras haya un cofre sin abrir.
  const quest0 = $e("questCard");
  quest0?.insertAdjacentHTML("beforebegin", `<button type="button" class="chest-card glass" id="chestCard" hidden>${chestEl("comun", "idle", 56)}<div><b>¡Tienes un cofre de mascota!</b><small id="chestCardText">Ábrelo para descubrir qué mascota te sale</small></div><span>›</span></button>`);
  $e("chestCard")?.addEventListener("click", openChestDialog);

  /* ---------- Álbum ---------- */
  document.head.insertAdjacentHTML("beforeend", `<style>
    .album-head { margin: 4px 0 12px; }
    .album-head b { font: 800 20px/1.2 var(--display); color: var(--gold); }
    .album-rar { margin: 16px 0 6px; display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
    .album-rar b { font-size: 15px; }
    .album-prize { font-size: 12px; color: var(--muted); margin: 4px 0 8px; }
    .album-prize.done { color: var(--gold); }
    .album-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
    .album-cell { display: grid; justify-items: center; gap: 2px; padding: 8px 2px 6px; border-radius: 12px; background: rgba(255,255,255,.04); border: 1px solid var(--line); text-align: center; font-size: 11px; line-height: 1.2; min-height: 92px; }
    .album-cell.have { background: rgba(var(--accent-rgb), .1); }
    .album-cell .sprite { margin: 0; }
    .album-cell .q { width: 56px; height: 56px; display: grid; place-items: center; font: 800 26px/1 var(--display); color: rgba(255,255,255,.25); }
    .sprite.sil em { filter: brightness(0); opacity: .7; animation: none; }
    .sprite.sil::before { display: none; }
  </style>`);
  $e("petTabs")?.insertAdjacentHTML("beforeend", '<button type="button" data-pet-tab="album">Álbum</button>');

  function renderAlbum(box) {
    const ps = state.petSystem, col = ps.collected || {}, have = collectedAll(state);
    let html = `<div class="album-head"><b>Colección ${have}/${TOTAL_ALL}</b><div class="bar" style="margin-top:6px"><div class="fill" style="width:${(have / TOTAL_ALL) * 100}%"></div></div><p class="sub" style="margin-top:6px">Las que aún no tienes aparecen en negro. Completa cada rareza para ganar su título y un cofre.</p></div>`;
    RARITY_ORDER.forEach((r) => {
      const ids = speciesIn(r), n = collectedIn(state, r), w = REWARDS[r], done = n >= TOTALS[r];
      html += `<div class="album-rar"><b>${PLURAL[r]}</b><span class="tag rarity ${RARITY[r].cls}">${n}/${TOTALS[r]}</span></div>`;
      html += `<div class="album-prize ${done ? "done" : ""}">${done ? "✅" : "🏆"} Premio: título «${w.title}»${w.chest ? ` + cofre ${RARITY[w.chest].name.toLowerCase()}` : ""}</div><div class="album-grid">`;
      ids.forEach((id) => {
        const got = !!col[id];
        const mine = ps.pets.find((p) => p.species === id) || ps.eggs.find((e) => e.species === id);
        const fake = { species: id, rarity: r, stage: 1 };
        const sprite = got && mine ? spriteHtml(mine, 56, !!ps.eggs.includes(mine)) : got ? pxHtml(fake, 56, 0, false) : pxHtml(fake, 56, 7, false).replace('class="sprite px', 'class="sprite sil px');
        html += `<div class="album-cell ${got ? "have" : ""}">${sprite}<span>${got ? safe(SPECIES[id].name) : "???"}</span></div>`;
      });
      for (let i = ids.length; i < TOTALS[r]; i++) html += '<div class="album-cell"><span class="q">?</span><span>Pronto</span></div>';
      html += "</div>";
    });
    html += `<div class="album-prize ${have >= TOTAL_ALL ? "done" : ""}" style="margin-top:14px">${have >= TOTAL_ALL ? "✅" : "👑"} Las ${TOTAL_ALL}: título «${ALL_TITLE}»</div>`;
    box.innerHTML = html;
  }

  /* ---------- Lista de mascotas y huevos ---------- */
  window.renderPets = function () {
    const ps = state.petSystem;
    setSegment("petTabs", "petTab", ps.tab);
    const box = $e("petsContent");
    if (ps.tab === "album") { renderAlbum(box); return; }
    if (ps.tab === "pets") {
      const sorted = ps.pets.slice().sort((a, b) => RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity));
      box.innerHTML = sorted.length
        ? '<p class="sub">Tu compañera te da su poder. Cada mascota crece 1 día por cada día con tu meta cumplida. Cuando llega al tope, tócale «Evolucionar».</p>' + sorted.map((d) => {
            const fr = petFrame(d), sp = speciesOf(d), on = d.id === ps.companionId;
            const info = fr.ready ? "¡Lista para evolucionar!" : fr.next ? `Día ${d.growth || 0} de ${fr.next} para la siguiente etapa` : "Forma final alcanzada";
            return `<article class="task pet-card ${on ? "companion" : ""}">${spriteHtml(d, 84, false)}<div class="taskmain"><div class="title">${safe(sp.name)}</div><div class="meta">${rarityTag(d)}<span class="tag">Etapa ${fr.etapa}/8 · ${fr.stageName}</span>${fr.ready ? '<span class="tag evo">✨ Puede evolucionar</span>' : ""}${on ? '<span class="tag gold">⭐ Compañera</span>' : ""}</div><div class="bar"><div class="fill" style="width:${fr.frac * 100}%"></div></div><div class="sub" style="margin-top:4px">${info} · ${safe(sp.powerText)}</div>${fr.ready ? evoBtn("pet", d) : ""}${on ? "" : `<div style="margin-top:10px"><button type="button" class="btn sm" data-act="companion" data-id="${safe(d.id)}">Elegir como compañera</button></div>`}</div></article>`;
          }).join("")
        : '<div class="empty"><b>🐾</b>Aún no ha eclosionado ninguna mascota. ¡Sigue incubando!</div>';
      return;
    }
    const list = ps.tab === "eggs" ? ps.eggs : ps.eggs.filter((e) => ps.activeEggIds.includes(e.id));
    const sorted = list.slice().sort((a, b) => RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity));
    box.innerHTML = `<p class="sub">${ps.activeEggIds.length}/${ps.incubatorSlots} plazas de incubación en uso · +1 punto por día con meta cumplida.</p>` +
      (ps.tab === "eggs" ? `<details class="rarity-help"><summary>¿Qué mascota sale de cada huevo?</summary><p>${RARITY_ORDER.map((r) => { const ids = speciesIn(r); return `<b>${RARITY[r].name}</b> (${RARITY[r].days} días): ${ids.length ? ids.map((id) => `${SPECIES[id].icon} ${SPECIES[id].name}`).join(", ") : "pronto"}`; }).join("<br>")}<br><br>Cómo se consiguen: común en la Tienda o el cofre semanal · raro con racha de 7 días, cofre o duelos · épico con racha de 14 o logros de plata · legendario con racha de 30 o logros de oro · mítico con racha de 100 o todos los logros.</p></details>` : "") +
      (sorted.length
        ? sorted.map((e) => {
            const fr = eggFrame(e), on = ps.activeEggIds.includes(e.id);
            return `<article class="task">${spriteHtml(e, 76, true)}<div class="taskmain"><div class="title">Huevo de ${safe(speciesOf(e).name)}</div><div class="meta">${rarityTag(e)}<span class="tag ${on ? "gold" : ""}">${on ? "🔥 Incubando" : "Guardado"}</span>${fr.ready ? '<span class="tag evo">✨ Listo</span>' : ""}<span>Etapa ${fr.stage}/8 · ${fr.stageName} · ${e.progress}/${eggGoal(e)}</span></div><div class="bar"><div class="fill" style="width:${(e.progress / eggGoal(e)) * 100}%"></div></div>${fr.ready ? evoBtn("egg", e) : ""}${ps.tab === "eggs" ? `<div style="margin-top:10px"><button type="button" class="${on ? "ghost" : "btn"} sm" data-act="incubate" data-id="${safe(e.id)}">${on ? "Retirar" : "Incubar"}</button></div>` : ""}</div></article>`;
          }).join("")
        : '<div class="empty"><b>🥚</b>No hay huevos aquí.</div>');
  };

  /* ---------- Mascota destacada (pantalla Aventurero) ---------- */
  function paintShowcase() {
    const ps = state.petSystem;
    const box = $e("petShowcase");
    if (!box) return;
    box.querySelector(".evo-btn")?.remove();
    box.querySelector(".chest-open")?.remove();
    const hasChest = (ps.chests || []).length > 0;
    if ($e("chestCard")) $e("chestCard").hidden = !hasChest;
    if (hasChest && $e("chestCardText")) $e("chestCardText").textContent = ps.chests.length > 1 ? `Tienes ${ps.chests.length} cofres por abrir` : `${chestName(ps.chests[0]).replace("🎁 ", "")}: ábrelo para ver qué mascota te sale`;
    if (hasChest) $e("petShowcaseFill").parentElement.insertAdjacentHTML("afterend", `<button type="button" class="btn sm evo-btn chest-open">${chestName(ps.chests[0])}: abrir</button>`);
    const egg = ps.eggs.find((e) => ps.activeEggIds.includes(e.id));
    const pet = companion() || ps.pets[ps.pets.length - 1];
    const readyEgg = ps.eggs.find((e) => eggReady(e));
    if (pet) {
      const fr = petFrame(pet), sp = speciesOf(pet);
      $e("petShowcaseName").textContent = `${sp.name} · Etapa ${fr.etapa}/8 · ${fr.stageName}`;
      $e("petShowcaseText").textContent = fr.ready ? `¡${sp.name} está lista para evolucionar!` : fr.next ? `Compañera: ${sp.powerText}. Día ${pet.growth || 0} de ${fr.next} para la siguiente etapa.` : `Compañera: ${sp.powerText}. ¡Forma final alcanzada!`;
      $e("petShowcaseFill").style.width = fr.frac * 100 + "%";
      if (fr.ready) $e("petShowcaseFill").parentElement.insertAdjacentHTML("afterend", evoBtn("pet", pet));
      else if (readyEgg) $e("petShowcaseFill").parentElement.insertAdjacentHTML("afterend", evoBtn("egg", readyEgg));
    } else if (egg) {
      const fr = eggFrame(egg);
      $e("petShowcaseName").textContent = `Huevo de ${speciesOf(egg).name} · Etapa ${fr.stage}/8 · ${fr.stageName}`;
      $e("petShowcaseText").textContent = fr.ready ? (eggTarget(egg) === 4 ? "¡Está listo para eclosionar!" : "¡Tu huevo puede evolucionar!") : `Incubación ${egg.progress}/${eggGoal(egg)}. Cumple tu meta diaria para que avance.`;
      if (fr.ready) $e("petShowcaseFill").parentElement.insertAdjacentHTML("afterend", evoBtn("egg", egg));
    }
  }

  const baseRender = window.render;
  window.render = function () {
    if (migrate()) save();
    const r = baseRender.apply(this, arguments);
    try { paintShowcase(); } catch (_) { /* no romper la app */ }
    return r;
  };
  render();

  // Cosas del creador (título, fondo, mascota exclusiva y panel) y regalos/eventos para todos.
  const cr = document.createElement("script");
  cr.src = "./creator.js";
  document.body.appendChild(cr);
})();
