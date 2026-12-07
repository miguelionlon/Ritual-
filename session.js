/* =========================================================
   Ritual — cierre de sesión
   Al cerrar sesión, el progreso queda guardado en la cuenta y
   este dispositivo vuelve a empezar desde cero, como recién
   instalado. Si la sesión se cierra desde fuera (cuenta
   eliminada o sesión revocada), también se limpia el dispositivo.
   Carga después de app.js y usa sus globales.
   ========================================================= */
(() => {
  let wiping = false;
  let knownUserId = null;

  function wipeDevice() {
    wiping = true;
    clearTimeout(syncTimer);
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith("ritual-") || k.startsWith("sb-"))
        .forEach((k) => localStorage.removeItem(k));
      sessionStorage.clear();
    } catch (_) { /* almacenamiento no disponible */ }
    location.replace(location.pathname);
  }

  async function signOutAndWipe() {
    accountStatus("Guardando tu progreso y cerrando sesión…");
    clearTimeout(syncTimer);
    if (ritualSupabase && ritualUser && !ui.awaitingSyncChoice) {
      const { error } = await ritualSupabase.from("ritual_progress").upsert(
        { user_id: ritualUser.id, payload: state, updated_at: new Date().toISOString() },
        { onConflict: "user_id" }
      );
      if (error && !confirm("No se pudo guardar tu último progreso en la nube. ¿Cerrar sesión igual? Se perderán los cambios que no se guardaron.")) {
        accountStatus("Sesión abierta. Revisa tu conexión e inténtalo de nuevo.");
        return;
      }
    }
    wiping = true;
    if (typeof unsubscribePush === "function") {
      await Promise.race([unsubscribePush(), new Promise((r) => setTimeout(r, 2500))]);
    }
    if (ritualSupabase) {
      try { await ritualSupabase.auth.signOut(); } catch (_) { /* ya estaba cerrada */ }
    }
    wipeDevice();
  }

  function setup() {
    // Nada se vuelve a guardar mientras se limpia el dispositivo.
    const baseSave = save;
    save = function () { if (!wiping) baseSave(); };

    // Reemplaza el botón para quitar el comportamiento anterior (cerrar sin limpiar).
    const old = $("accountSignout");
    const btn = old.cloneNode(true);
    old.replaceWith(btn);
    btn.addEventListener("click", () => {
      confirmDialog(
        "¿Cerrar sesión?",
        "Tu progreso queda guardado en tu cuenta y este dispositivo vuelve a empezar desde cero, como recién instalado. Para recuperarlo, vuelve a iniciar sesión.",
        "Cerrar sesión",
        signOutAndWipe
      );
    });

    // Escucha la sesión cuando el cliente de Supabase esté listo.
    const wait = setInterval(() => {
      if (!ritualSupabase) return;
      clearInterval(wait);
      ritualSupabase.auth.onAuthStateChange((event, session) => {
        if (event === "SIGNED_OUT" && knownUserId && !wiping) { wipeDevice(); return; }
        knownUserId = session?.user?.id || null;
      });
    }, 200);
    setTimeout(() => clearInterval(wait), 30000);
  }

  // app.js prepara la interfaz en DOMContentLoaded; esto corre justo después.
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setup);
  else setup();
})();
