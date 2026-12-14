/* =========================================================
   Ritual — funciones en línea
   · Estadísticas del día en Supabase (para los recordatorios)
   · Recordatorios con notificaciones push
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

function initSocial() {
  wireReminders();
}
