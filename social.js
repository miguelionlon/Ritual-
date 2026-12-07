/* =========================================================
   Ritual — funciones en línea
   · Estadísticas del día en Supabase (para recordatorios y desafíos)
   · Recordatorios con notificaciones push
   · Desafíos entre amigos: racha compartida, duelo semanal y misión en equipo
   Depende de app.js (state, ritualSupabase, ritualUser, helpers).
   ========================================================= */
"use strict";

const VAPID_PUBLIC_KEY = "BLKklszeeTMQ2ZXAHJbRLpNOnkP3ra81aMau69LKJ4IKwi7Eb_B-z5il-NIzODBVGUNbzEu9r5kJneqVWmLU4Qg";
const REMINDER_FN = () => `${SUPABASE_URL}/functions/v1/ritual-reminders`;

/* ---------------- Estadísticas del día ---------------- */
function todayStats() {
  const evs = state.diary[state.date]?.events || [];
  const xp = evs.reduce((a, e) => a + (Number(e.xp) || 0), 0);
  const rest = isRestDay(state.date);
  const done = dailyDoneCount(), goal = dailyGoalCount();
  return { day: state.date, xp: Math.max(0, xp), done, goal: rest ? 0 : goal, goal_met: rest || (dailyHabits().length > 0 && done >= goal), rest, streak: state.streak || 0 };
}
let statsTimer = null;
function syncDailyStats() {
  if (!ritualSupabase || !ritualUser) return;
  clearTimeout(statsTimer);
  statsTimer = setTimeout(async () => {
    const s = todayStats();
    await ritualSupabase.from("ritual_daily_stats").upsert({ user_id: ritualUser.id, ...s, updated_at: new Date().toISOString() }, { onConflict: "user_id,day" });
  }, 1500);
}

/* ---------------- Recordatorios ---------------- */
const pushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

function b64ToBytes(b64) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function remindersStatus(t) { $("remindersStatus").textContent = t; }

function openReminders() {
  const r = state.reminders;
  $("remEnabled").checked = !!r.enabled;
  $("remMorningOn").checked = r.morningOn !== false;
  $("remNightOn").checked = r.nightOn !== false;
  $("remMorning").value = r.morning || "09:00";
  $("remNight").value = r.night || "21:00";
  $("remTimes").hidden = !r.enabled;
  if (!pushSupported()) remindersStatus("Este navegador no permite notificaciones. Instala Ritual en la pantalla de inicio con Chrome.");
  else if (!ritualUser) remindersStatus("Para recibir recordatorios con la app cerrada necesitas iniciar sesión (Ajustes → Cuenta).");
  else if (Notification.permission === "denied") remindersStatus("Las notificaciones están bloqueadas. Actívalas en los ajustes del teléfono para Ritual o Chrome.");
  else remindersStatus(r.enabled ? "Activos. Solo te avisamos si aún no cumples tu meta del día." : "Te avisaremos si te faltan hábitos por cumplir.");
  openSheet("remindersDialog");
}

function reminderTimes() {
  const r = state.reminders, t = [];
  if (r.morningOn !== false && r.morning) t.push(r.morning);
  if (r.nightOn !== false && r.night) t.push(r.night);
  return t;
}

async function subscribePush() {
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(VAPID_PUBLIC_KEY) });
  const j = sub.toJSON();
  const { error } = await ritualSupabase.from("ritual_push_subscriptions").upsert({
    endpoint: j.endpoint, user_id: ritualUser.id, p256dh: j.keys.p256dh, auth: j.keys.auth,
    times: reminderTimes(), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    theme: state.profile.background || "", enabled: true, updated_at: new Date().toISOString(),
  }, { onConflict: "endpoint" });
  if (error) throw error;
}

async function unsubscribePush() {
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      if (ritualSupabase && ritualUser) await ritualSupabase.from("ritual_push_subscriptions").delete().eq("endpoint", sub.endpoint);
      await sub.unsubscribe();
    }
  } catch (_) { /* nada que limpiar */ }
}

async function setRemindersEnabled(on) {
  const r = state.reminders;
  if (!on) {
    r.enabled = false; save();
    $("remTimes").hidden = true;
    await unsubscribePush();
    remindersStatus("Recordatorios desactivados.");
    return;
  }
  if (!pushSupported()) { $("remEnabled").checked = false; return remindersStatus("Este navegador no permite notificaciones."); }
  if (!ritualUser) { $("remEnabled").checked = false; return remindersStatus("Primero inicia sesión en Ajustes → Cuenta. Los recordatorios llegan desde tu cuenta."); }
  const perm = await Notification.requestPermission();
  if (perm !== "granted") { $("remEnabled").checked = false; return remindersStatus("Sin permiso no podemos avisarte. Puedes darlo desde los ajustes del teléfono."); }
  remindersStatus("Activando…");
  try {
    await subscribePush();
    r.enabled = true; save();
    $("remTimes").hidden = false;
    remindersStatus("¡Listo! Te avisaremos a las horas elegidas si te faltan hábitos.");
    FX.feedback("complete");
  } catch (err) {
    $("remEnabled").checked = false;
    remindersStatus("No se pudo activar: " + (err.message || err));
  }
}

async function updateReminderTimes() {
  const r = state.reminders;
  r.morning = $("remMorning").value || "09:00";
  r.night = $("remNight").value || "21:00";
  r.morningOn = $("remMorningOn").checked;
  r.nightOn = $("remNightOn").checked;
  save();
  if (r.enabled && ritualUser) {
    try { await subscribePush(); remindersStatus("Horario guardado."); } catch (err) { remindersStatus("No se pudo guardar: " + err.message); }
  }
}

async function testReminder() {
  if (!ritualUser || !state.reminders.enabled) return remindersStatus("Activa los recordatorios primero.");
  remindersStatus("Enviando notificación de prueba…");
  try {
    const { data } = await ritualSupabase.auth.getSession();
    const res = await fetch(REMINDER_FN(), { method: "POST", headers: { Authorization: "Bearer " + data.session.access_token, "Content-Type": "application/json", apikey: SUPABASE_KEY }, body: "{}" });
    const j = await res.json();
    remindersStatus(j.results?.includes("sent") ? "Enviada. Debería llegarte en unos segundos." : "No se pudo enviar. Desactiva y vuelve a activar los recordatorios.");
  } catch (err) {
    remindersStatus("No se pudo enviar: " + err.message);
  }
}

function wireReminders() {
  $("remEnabled").addEventListener("change", (e) => setRemindersEnabled(e.target.checked));
  ["remMorning", "remNight", "remMorningOn", "remNightOn"].forEach((id) => $(id).addEventListener("change", updateReminderTimes));
  $("remTest").addEventListener("click", testReminder);
}

/* ---------------- Desafíos ---------------- */
const CHALLENGE_TYPES = {
  streak: { icon: "🔥", name: "Racha compartida", desc: "Los dos deben cumplir su meta diaria cada día. Si uno falla, la racha se rompe. Premios a los 7, 14 y 30 días." },
  duel: { icon: "⚔️", name: "Duelo semanal", desc: "7 días: gana quien consiga más XP. El ganador recibe un huevo raro y 5 monedas." },
  team: { icon: "🤝", name: "Misión en equipo", desc: "7 días para llegar juntos a una meta de hábitos completados. Si lo logran, ambos reciben un huevo raro." },
};
let challengeData = { list: [], profiles: new Map(), stats: [] , loaded: false };

async function refreshChallenges() {
  const card = $("challengesBody");
  if (!card) return;
  if (!ritualSupabase || !ritualUser) {
    card.innerHTML = '<p class="sub">Inicia sesión y agrega amigos para retarlos a una racha compartida, un duelo de XP o una misión en equipo.</p>';
    $("newChallenge").hidden = true;
    return;
  }
  $("newChallenge").hidden = false;
  const me = ritualUser.id;
  const { data: list, error } = await ritualSupabase.from("ritual_challenges").select("*").or(`creator.eq.${me},opponent.eq.${me}`).in("status", ["pending", "active", "finished"]).order("created_at", { ascending: false }).limit(20);
  if (error) { card.innerHTML = '<p class="sub">No se pudieron cargar los desafíos.</p>'; return; }
  const others = [...new Set((list || []).map((c) => (c.creator === me ? c.opponent : c.creator)))];
  const profs = others.length ? await ritualSupabase.from("ritual_profiles").select("user_id,username,avatar").in("user_id", others) : { data: [] };
  const active = (list || []).filter((c) => c.status !== "pending" && c.start_date);
  let stats = [];
  if (active.length) {
    const from = active.reduce((a, c) => (c.start_date < a ? c.start_date : a), active[0].start_date);
    const ids = [me, ...others];
    const r = await ritualSupabase.from("ritual_daily_stats").select("user_id,day,xp,done,goal_met,rest").in("user_id", ids).gte("day", from);
    stats = r.data || [];
  }
  challengeData = { list: list || [], profiles: new Map((profs.data || []).map((p) => [p.user_id, p])), stats, loaded: true };
  await settleChallenges();
  renderChallenges();
}

function statOf(uid, day) { return challengeData.stats.find((s) => s.user_id === uid && s.day === day); }
function sumStats(uid, from, to, key) {
  return challengeData.stats.filter((s) => s.user_id === uid && s.day >= from && s.day <= to).reduce((a, s) => a + (Number(s[key]) || 0), 0);
}
function sharedStreak(c, other) {
  const me = ritualUser.id, today = dayKey();
  let n = 0;
  for (let d = c.start_date; d <= today; d = addDays(d, 1)) {
    const a = statOf(me, d), b = statOf(other, d);
    const ok = (s) => s && (s.goal_met || s.rest);
    if (ok(a) && ok(b)) n++;
    else if (d === today) break;
    else n = 0;
  }
  return n;
}
function challengeInfo(c) {
  const me = ritualUser.id, other = c.creator === me ? c.opponent : c.creator;
  const today = dayKey();
  if (c.type === "duel") {
    const mine = sumStats(me, c.start_date, c.end_date, "xp"), theirs = sumStats(other, c.start_date, c.end_date, "xp");
    return { other, mine, theirs, over: today > c.end_date, daysLeft: Math.max(0, daysBetween(today, c.end_date)) };
  }
  if (c.type === "team") {
    const total = sumStats(me, c.start_date, c.end_date, "done") + sumStats(other, c.start_date, c.end_date, "done");
    return { other, total, target: c.target || 30, over: today > c.end_date, daysLeft: Math.max(0, daysBetween(today, c.end_date)) };
  }
  return { other, streak: sharedStreak(c, other) };
}

/* Entrega premios una sola vez por desafío y cierra los que terminaron. */
async function settleChallenges() {
  const claims = state.challengeClaims;
  let changed = false;
  for (const c of challengeData.list) {
    if (c.status === "pending" || !c.start_date) continue;
    const info = challengeInfo(c);
    if (c.type === "duel" && info.over && !claims[c.id]) {
      claims[c.id] = true; changed = true;
      if (info.mine > info.theirs) { addCoins(5, "Ganaste el duelo semanal", "⚔️"); giveEgg("raro", "Victoria en duelo semanal"); }
      else if (info.mine === info.theirs) addCoins(3, "Empate en el duelo semanal", "⚔️");
      else addCoins(1, "Premio por participar en el duelo", "⚔️");
    }
    if (c.type === "team") {
      if (info.total >= info.target && !claims[c.id]) { claims[c.id] = true; changed = true; addCoins(5, "Misión en equipo cumplida", "🤝"); giveEgg("raro", "Misión en equipo cumplida"); }
    }
    if (c.type === "streak") {
      [[7, () => giveEgg("epico", "Racha compartida de 7 días")], [14, () => addCoins(10, "Racha compartida de 14 días", "🔥")], [30, () => giveEgg("legendario", "Racha compartida de 30 días")]].forEach(([n, fn]) => {
        const k = `${c.id}:${n}`;
        if (info.streak >= n && !claims[k]) { claims[k] = true; changed = true; fn(); }
      });
    }
    if (c.status === "active" && (c.type === "duel" || c.type === "team") && info.over) {
      await ritualSupabase.from("ritual_challenges").update({ status: "finished", updated_at: new Date().toISOString() }).eq("id", c.id);
      c.status = "finished";
    }
  }
  if (changed) { save(); render(); }
}

function renderChallenges() {
  const box = $("challengesBody");
  if (!box || !challengeData.loaded) return;
  const me = ritualUser?.id;
  const rows = challengeData.list.filter((c) => c.status !== "finished" || daysBetween(c.end_date || c.updated_at?.slice(0, 10) || dayKey(), dayKey()) <= 7);
  if (!rows.length) { box.innerHTML = '<p class="sub">No tienes desafíos activos. ¡Reta a un amigo!</p>'; return; }
  box.innerHTML = rows.map((c) => {
    const T = CHALLENGE_TYPES[c.type], other = c.creator === me ? c.opponent : c.creator, p = challengeData.profiles.get(other) || {};
    const name = `@${safe(p.username || "amigo")}`;
    if (c.status === "pending") {
      return c.opponent === me
        ? `<article class="task challenge"><div class="ch-ico">${T.icon}</div><div class="taskmain"><div class="title">${name} te reta: ${T.name}</div><div class="sub">${T.desc}</div><div class="row-actions"><button type="button" class="btn sm" data-act="ch-accept" data-id="${c.id}">Aceptar</button><button type="button" class="ghost sm" data-act="ch-decline" data-id="${c.id}">Rechazar</button></div></div></article>`
        : `<article class="task challenge"><div class="ch-ico">${T.icon}</div><div class="taskmain"><div class="title">${T.name} con ${name}</div><div class="meta"><span class="tag">Esperando respuesta</span></div><div class="row-actions"><button type="button" class="ghost sm" data-act="ch-cancel" data-id="${c.id}">Cancelar</button></div></div></article>`;
    }
    const info = challengeInfo(c);
    let body = "";
    if (c.type === "duel") {
      const tot = Math.max(1, info.mine + info.theirs), lead = info.mine === info.theirs ? "Empate" : info.mine > info.theirs ? "Vas ganando" : "Vas perdiendo";
      body = `<div class="duel"><span>Tú <b>${info.mine}</b></span><div class="duel-bar"><i style="width:${(info.mine / tot) * 100}%"></i></div><span><b>${info.theirs}</b> ${name}</span></div><div class="meta"><span class="tag">${info.over ? (info.mine > info.theirs ? "🏆 Ganaste" : info.mine === info.theirs ? "Empate" : "Terminó") : lead}</span><span>${info.over ? "Duelo terminado" : `Quedan ${info.daysLeft} días`}</span></div>`;
    } else if (c.type === "team") {
      body = `<div class="bar"><div class="fill" style="width:${Math.min(100, (info.total / info.target) * 100)}%"></div></div><div class="meta"><span><b>${info.total}</b> / ${info.target} hábitos juntos</span><span>${info.total >= info.target ? "🎉 ¡Cumplida!" : info.over ? "Terminó" : `Quedan ${info.daysLeft} días`}</span></div>`;
    } else {
      body = `<div class="meta"><span class="tag gold">🔥 ${info.streak} ${info.streak === 1 ? "día" : "días"} juntos</span><span>Próximo premio: ${info.streak < 7 ? "7 días · huevo épico" : info.streak < 14 ? "14 días · 10 monedas" : info.streak < 30 ? "30 días · huevo legendario" : "¡todos ganados!"}</span></div>`;
    }
    const close = c.status === "active" ? `<button type="button" class="mini-btn" data-act="ch-cancel" data-id="${c.id}" aria-label="Abandonar desafío">×</button>` : "";
    return `<article class="task challenge"><div class="ch-ico">${T.icon}</div><div class="taskmain"><div class="title">${T.name} · ${name}</div>${body}</div>${close}</article>`;
  }).join("");
}

async function openNewChallenge(preselect) {
  if (!ritualUser) return alertDialog("Inicia sesión", "Los desafíos necesitan tu cuenta para compartir el progreso con tu amigo.");
  const me = ritualUser.id;
  const fs = await ritualSupabase.from("ritual_friendships").select("*").or(`user_low.eq.${me},user_high.eq.${me}`);
  const ids = (fs.data || []).map((f) => (f.user_low === me ? f.user_high : f.user_low));
  if (!ids.length) return alertDialog("Aún no tienes amigos", "Agrega amigos en Aventurero → Amigos para poder retarlos.");
  const profs = await ritualSupabase.from("ritual_profiles").select("user_id,username,avatar").in("user_id", ids);
  $("chFriend").innerHTML = (profs.data || []).map((p) => `<option value="${p.user_id}" ${p.user_id === preselect ? "selected" : ""}>@${safe(p.username)}</option>`).join("");
  setPills("chTypePills", "chType", "streak");
  $("chTargetWrap").hidden = true;
  $("chTypeDesc").textContent = CHALLENGE_TYPES.streak.desc;
  closeSheet("friendsDialog");
  openSheet("challengeDialog");
}

async function sendChallenge() {
  const type = $("chType").value, opponent = $("chFriend").value;
  if (!opponent) return;
  const row = { type, creator: ritualUser.id, opponent, status: "pending" };
  if (type === "team") row.target = clampInt($("chTarget").value, 5, 200, 30);
  const { error } = await ritualSupabase.from("ritual_challenges").insert(row);
  if (error) return alertDialog("No se pudo enviar", error.message);
  closeSheet("challengeDialog");
  toast("Desafío enviado", "⚔️");
  FX.feedback("complete");
  refreshChallenges();
}

async function respondChallenge(id, accept) {
  const { error } = await ritualSupabase.rpc("respond_ritual_challenge", { challenge_id: id, accept });
  if (error) return toast("No se pudo responder: " + error.message, "⚠️");
  toast(accept ? "¡Desafío aceptado! Que gane el más constante." : "Desafío rechazado", accept ? "⚔️" : "👋");
  if (accept) FX.feedback("levelup");
  syncDailyStats();
  refreshChallenges();
}

function cancelChallenge(id) {
  confirmDialog("¿Abandonar desafío?", "El desafío se cerrará para los dos.", "Abandonar", async () => {
    await ritualSupabase.from("ritual_challenges").update({ status: "cancelled", updated_at: new Date().toISOString() }).eq("id", id);
    refreshChallenges();
  });
}

function wireChallenges() {
  Object.assign(ACTIONS, {
    "ch-accept": (b) => respondChallenge(b.dataset.id, true),
    "ch-decline": (b) => respondChallenge(b.dataset.id, false),
    "ch-cancel": (b) => cancelChallenge(b.dataset.id),
    "friend-challenge": (b) => openNewChallenge(b.dataset.id),
  });
  $("newChallenge").addEventListener("click", () => openNewChallenge());
  wirePills("chTypePills", "chType", (v) => { $("chTargetWrap").hidden = v !== "team"; $("chTypeDesc").textContent = CHALLENGE_TYPES[v].desc; });
  $("chSend").addEventListener("click", sendChallenge);
}

function initSocial() {
  wireReminders();
  wireChallenges();
  setTimeout(refreshChallenges, 1500);
  setInterval(() => { if (ui.view === "hero") refreshChallenges(); }, 120000);
}
