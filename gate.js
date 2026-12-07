/* =========================================================
   Ritual — acceso a la beta cerrada
   Para usar la app hay que tener una cuenta activada con un
   código de invitación. Supabase valida el código
   (check_beta_code / redeem_beta_code) y, sin código, la cuenta
   no puede usar la nube (políticas «solo beta»).
   Carga después de app.js y usa sus globales.
   ========================================================= */
(() => {
  const MEMBER_KEY = "ritual-beta-member";   // id de la cuenta ya verificada en este dispositivo
  const PENDING_KEY = "ritual-beta-code";    // código escrito antes de crear la cuenta o entrar con Google
  const AUTH_KEY = "ritual-auth-v1";

  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* sin almacenamiento */ } },
    del: (k) => { try { localStorage.removeItem(k); } catch (_) { /* sin almacenamiento */ } },
  };
  const storedUserId = () => {
    try { const s = JSON.parse(store.get(AUTH_KEY) || "null"); return s?.user?.id || null; } catch (_) { return null; }
  };
  const normCode = (c) => String(c || "").replace(/\s+/g, "").toUpperCase();
  const sb = () => (typeof ritualSupabase !== "undefined" ? ritualSupabase : null);

  let open = false;
  let passed = false;
  let mode = "signup"; // signup | login
  const queuedSheets = [];
  let tourPending = false;

  /* ---------- Estilos ---------- */
  const css = document.createElement("style");
  css.textContent = `
    #betaGate { position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; padding: 0; border: 0;
      background: radial-gradient(120% 80% at 50% 0%, rgba(var(--accent-rgb), .28), transparent 60%), #0d0708; color: var(--text, #f6ece6);
      display: none; overflow-y: auto; }
    #betaGate[open] { display: grid; place-items: center; }
    #betaGate::backdrop { background: #0d0708; }
    .gate-card { width: min(420px, calc(100% - 32px)); margin: 32px auto; padding: 26px 22px 22px; text-align: center; }
    .gate-logo { width: 74px; height: 74px; margin: 0 auto 10px; border-radius: 20px; display: grid; place-items: center;
      background: rgba(var(--accent-rgb), .16); border: 1px solid rgba(var(--accent-rgb), .55); }
    .gate-logo svg { width: 48px; height: 48px; fill: none; stroke: var(--accent); stroke-width: 6; }
    .gate-logo svg path { fill: var(--accent); stroke: none; }
    .gate-card h2 { font-size: 26px; margin: 4px 0 6px; }
    .gate-card .eyebrow { margin-bottom: 4px; }
    .gate-card p.sub { margin: 0 0 16px; }
    .gate-card .field { text-align: left; margin-bottom: 12px; }
    .gate-card input { width: 100%; }
    #gateCode, #gateCode2 { text-align: center; font-size: 20px; letter-spacing: .12em; text-transform: uppercase; font-weight: 800; }
    .gate-card .btn, .gate-card .ghost { width: 100%; justify-content: center; margin-top: 6px; }
    .gate-status { min-height: 20px; margin: 10px 0 0; font-size: 14px; color: var(--accent-2); }
    .gate-link { display: inline-block; margin-top: 14px; color: var(--accent-2); font-weight: 700; font-size: 14px; background: none; border: 0; }
    .gate-google { display: flex; align-items: center; gap: 10px; background: #fff !important; color: #1f1f1f !important; border: 0 !important; font-weight: 700; }
    .gate-google svg { width: 20px; height: 20px; }
    .gate-or { display: flex; align-items: center; gap: 10px; margin: 16px 0 12px; color: var(--muted); font-size: 13px; }
    .gate-or::before, .gate-or::after { content: ""; flex: 1; height: 1px; background: var(--line, rgba(255,255,255,.12)); }
    .gate-spinner { width: 36px; height: 36px; margin: 10px auto; border-radius: 50%; border: 3px solid rgba(var(--accent-rgb), .25);
      border-top-color: var(--accent); animation: gateSpin .8s linear infinite; }
    @keyframes gateSpin { to { transform: rotate(360deg); } }
  `;
  document.head.appendChild(css);

  const LOGO = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42"/><path d="M35 77V23h23c13 0 21 7 21 18 0 8-5 14-13 17l17 19H64L49 60h-1v17zm13-30h9c6 0 9-2 9-6s-3-6-9-6h-9z"/></svg>';
  const GOOGLE = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

  /* ---------- Pantalla ---------- */
  function build() {
    document.body.insertAdjacentHTML("beforeend", `
    <dialog id="betaGate" aria-label="Acceso a la beta de Ritual">
      <div class="gate-card glass">
        <div class="gate-logo">${LOGO}</div>

        <section data-step="loading">
          <div class="gate-spinner"></div>
          <p class="sub">Comprobando tu acceso…</p>
        </section>

        <section data-step="code" hidden>
          <div class="eyebrow">Beta cerrada</div>
          <h2>Bienvenido a Ritual</h2>
          <p class="sub">Ritual está en beta. Para entrar necesitas un código de invitación.</p>
          <form id="gateCodeForm" autocomplete="off">
            <label class="field">Código de invitación<input id="gateCode" maxlength="32" placeholder="RT-XXXXXX" autocapitalize="characters" spellcheck="false" required></label>
            <button type="submit" class="btn">Continuar</button>
          </form>
          <p class="gate-status" data-status></p>
          <button type="button" class="gate-link" data-go="login">Ya tengo cuenta · Iniciar sesión</button>
        </section>

        <section data-step="auth" hidden>
          <div class="eyebrow" id="gateAuthEyebrow">Código aceptado ✓</div>
          <h2 id="gateAuthTitle">Crea tu cuenta</h2>
          <p class="sub" id="gateAuthSub">Tu progreso quedará guardado en tu cuenta.</p>
          <button type="button" class="btn gate-google" id="gateGoogle" hidden>${GOOGLE}<span>Continuar con Google</span></button>
          <div class="gate-or" id="gateOr" hidden>o con tu correo</div>
          <form id="gateAuthForm" autocomplete="on">
            <label class="field">Correo electrónico<input id="gateEmail" type="email" autocomplete="email" required></label>
            <label class="field">Contraseña<input id="gatePassword" type="password" minlength="8" autocomplete="new-password" required placeholder="Mínimo 8 caracteres"></label>
            <button type="submit" class="btn" id="gateAuthSubmit">Crear cuenta</button>
          </form>
          <p class="gate-status" data-status></p>
          <button type="button" class="gate-link" id="gateSwitch">¿Ya tienes cuenta? Inicia sesión</button><br>
          <button type="button" class="gate-link" data-go="code">← Usar otro código</button>
        </section>

        <section data-step="email" hidden>
          <div class="eyebrow">Un paso más</div>
          <h2>Revisa tu correo</h2>
          <p class="sub" id="gateEmailText">Te enviamos un enlace para confirmar tu cuenta. Ábrelo y vuelve aquí para iniciar sesión.</p>
          <button type="button" class="btn" data-go="login-after">Ya la confirmé · Iniciar sesión</button>
          <p class="sub" style="margin-top:12px">¿No llega? Revisa la carpeta de spam.</p>
        </section>

        <section data-step="activate" hidden>
          <div class="eyebrow">Activa tu cuenta</div>
          <h2>Falta tu código</h2>
          <p class="sub" id="gateActivateText">Tu cuenta aún no está en la beta. Ingresa tu código de invitación para activarla.</p>
          <form id="gateActivateForm" autocomplete="off">
            <label class="field">Código de invitación<input id="gateCode2" maxlength="32" placeholder="RT-XXXXXX" autocapitalize="characters" spellcheck="false" required></label>
            <button type="submit" class="btn">Activar</button>
          </form>
          <p class="gate-status" data-status></p>
          <button type="button" class="gate-link" id="gateSignout">Usar otra cuenta</button>
        </section>

        <section data-step="offline" hidden>
          <h2>Sin conexión</h2>
          <p class="sub">Para entrar a la beta por primera vez necesitas internet.</p>
          <button type="button" class="btn" id="gateRetry">Reintentar</button>
        </section>
      </div>
    </dialog>`);
  }

  const $g = (id) => document.getElementById(id);
  function step(name) {
    document.querySelectorAll("#betaGate section[data-step]").forEach((s) => { s.hidden = s.dataset.step !== name; });
    setStatus("");
    const focus = { code: "gateCode", activate: "gateCode2" }[name];
    if (focus) setTimeout(() => $g(focus)?.focus(), 50);
  }
  function setStatus(text) {
    document.querySelectorAll("#betaGate [data-status]").forEach((p) => {
      if (!p.closest("section").hidden) p.textContent = text;
    });
  }
  function busy(form, on) {
    form?.querySelectorAll("button, input").forEach((el) => { el.disabled = on; });
  }

  function showGate(name) {
    const d = $g("betaGate");
    if (!d.open) d.showModal();
    open = true;
    step(name);
  }
  function passGate() {
    passed = true;
    open = false;
    const d = $g("betaGate");
    if (d?.open) d.close();
    while (queuedSheets.length) openSheetBase(queuedSheets.shift());
    if (tourPending) { tourPending = false; setTimeout(() => startTourBase(), 400); }
  }

  function setMode(m) {
    mode = m;
    const signup = m === "signup";
    $g("gateAuthEyebrow").textContent = signup ? "Código aceptado ✓" : "Beta de Ritual";
    $g("gateAuthTitle").textContent = signup ? "Crea tu cuenta" : "Inicia sesión";
    $g("gateAuthSub").textContent = signup ? "Tu progreso quedará guardado en tu cuenta." : "Entra con la cuenta que ya usas en la beta.";
    $g("gateAuthSubmit").textContent = signup ? "Crear cuenta" : "Iniciar sesión";
    $g("gatePassword").autocomplete = signup ? "new-password" : "current-password";
    $g("gateSwitch").textContent = signup ? "¿Ya tienes cuenta? Inicia sesión" : "¿No tienes cuenta? Créala con tu código";
    document.querySelector('#betaGate [data-go="code"]').hidden = !signup;
  }

  const CODE_ERRORS = {
    invalid: "Ese código no existe. Revisa que esté bien escrito.",
    used: "Ese código ya fue usado. Pide uno nuevo a quien te invitó.",
    inactive: "Ese código fue desactivado.",
  };
  const authError = (msg) => {
    if (/Invalid login credentials/i.test(msg)) return "Correo o contraseña incorrectos.";
    if (/Email not confirmed/i.test(msg)) return "Primero confirma tu correo (revisa también la carpeta de spam).";
    if (/already registered|already been registered/i.test(msg)) return "Ese correo ya tiene cuenta. Inicia sesión.";
    if (/Password should be/i.test(msg)) return "La contraseña debe tener al menos 8 caracteres.";
    if (/provider is not enabled/i.test(msg)) return "El acceso con Google aún no está activado.";
    return msg || "Algo salió mal. Inténtalo de nuevo.";
  };

  /* ---------- Lógica ---------- */
  async function waitClient(ms = 8000) {
    const t0 = Date.now();
    while (!sb() && Date.now() - t0 < ms) await new Promise((r) => setTimeout(r, 150));
    return sb();
  }

  let evaluating = false;
  async function evaluate() {
    if (evaluating) return;
    evaluating = true;
    try {
      const client = await waitClient();
      if (!client) { if (!passed) showGate("offline"); return; }
      const { data } = await client.auth.getSession();
      const user = data.session?.user;
      if (!user) {
        store.del(MEMBER_KEY);
        if (passed) return;
        if (store.get(PENDING_KEY)) { setMode("signup"); showGate("auth"); } else showGate("code");
        return;
      }
      const { data: member, error } = await client.rpc("is_beta_member");
      if (error) {
        // Sin conexión: se confía en la última verificación de este dispositivo.
        if (store.get(MEMBER_KEY) === user.id) { if (!passed) passGate(); return; }
        if (!passed) showGate("offline");
        return;
      }
      if (member) {
        store.set(MEMBER_KEY, user.id);
        if (!passed) passGate();
        return;
      }
      store.del(MEMBER_KEY);
      const pending = store.get(PENDING_KEY);
      if (pending) { await redeem(pending, true); return; }
      passed = false;
      $g("gateActivateText").textContent = `La cuenta ${user.email || ""} aún no está en la beta. Ingresa tu código de invitación para activarla.`;
      showGate("activate");
    } finally {
      evaluating = false;
    }
  }

  async function redeem(code, silent) {
    const client = sb();
    if (!silent) setStatus("Activando…");
    const { data: res, error } = await client.rpc("redeem_beta_code", { p_code: normCode(code) });
    if (error || res !== "ok") {
      store.del(PENDING_KEY);
      showGate("activate");
      setStatus(error ? "No se pudo activar. Revisa tu conexión." : (CODE_ERRORS[res] || "No se pudo activar la cuenta."));
      return false;
    }
    store.del(PENDING_KEY);
    const { data } = await client.auth.getSession();
    if (data.session?.user) store.set(MEMBER_KEY, data.session.user.id);
    passGate();
    if (typeof toast === "function") toast("¡Bienvenido a la beta de Ritual!", "🎉");
    // Ahora que la cuenta está activa, la nube ya acepta su progreso.
    if (typeof loadCloudChoice === "function") setTimeout(loadCloudChoice, 300);
    if (typeof refreshChallenges === "function") setTimeout(refreshChallenges, 900);
    return true;
  }

  async function checkGoogle() {
    try {
      if (typeof SUPABASE_URL === "undefined" || !SUPABASE_URL) return;
      const r = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } });
      const j = await r.json();
      const on = !!j?.external?.google;
      $g("gateGoogle").hidden = !on;
      $g("gateOr").hidden = !on;
    } catch (_) { /* sin Google */ }
  }

  function wire() {
    const d = $g("betaGate");
    d.addEventListener("cancel", (e) => e.preventDefault()); // no se cierra con «atrás» ni Escape
    d.addEventListener("close", () => { if (!passed) setTimeout(() => { if (!passed && !d.open) d.showModal(); }, 0); });

    d.addEventListener("click", (e) => {
      const go = e.target.closest("[data-go]")?.dataset.go;
      if (!go) return;
      if (go === "code") { store.del(PENDING_KEY); step("code"); }
      if (go === "login" || go === "login-after") { setMode("login"); step("auth"); }
    });

    $g("gateCodeForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const code = normCode($g("gateCode").value);
      if (code.length < 6) return setStatus("Escribe el código completo.");
      const client = await waitClient(3000);
      if (!client) return setStatus("Sin conexión. Conéctate a internet e inténtalo de nuevo.");
      busy(e.target, true);
      setStatus("Revisando código…");
      const { data: res, error } = await client.rpc("check_beta_code", { p_code: code });
      busy(e.target, false);
      if (error) return setStatus("No se pudo revisar el código. Revisa tu conexión.");
      if (res !== "ok") return setStatus(CODE_ERRORS[res] || "Código no válido.");
      store.set(PENDING_KEY, code);
      setMode("signup");
      step("auth");
    });

    $g("gateSwitch").addEventListener("click", () => {
      if (mode === "signup") { setMode("login"); step("auth"); }
      else if (store.get(PENDING_KEY)) { setMode("signup"); step("auth"); }
      else step("code");
    });

    $g("gateAuthForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const client = sb();
      if (!client) return setStatus("Sin conexión. Inténtalo de nuevo.");
      const email = $g("gateEmail").value.trim();
      const password = $g("gatePassword").value;
      busy(e.target, true);
      setStatus(mode === "signup" ? "Creando tu cuenta…" : "Entrando…");
      if (mode === "signup") {
        const { data, error } = await client.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } });
        busy(e.target, false);
        if (error) return setStatus(authError(error.message));
        $g("gatePassword").value = "";
        if (!data.session) {
          $g("gateEmailText").textContent = `Te enviamos un enlace a ${email} para confirmar tu cuenta. Ábrelo y vuelve aquí para iniciar sesión.`;
          step("email");
        }
        // Con sesión inmediata, onAuthStateChange activa el código.
      } else {
        const { error } = await client.auth.signInWithPassword({ email, password });
        busy(e.target, false);
        if (error) return setStatus(authError(error.message));
        $g("gatePassword").value = "";
        showGate("loading");
      }
    });

    $g("gateGoogle").addEventListener("click", async () => {
      const client = sb();
      if (!client) return setStatus("Sin conexión. Inténtalo de nuevo.");
      setStatus("Abriendo Google…");
      const { error } = await client.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + location.pathname } });
      if (error) setStatus(authError(error.message));
    });

    $g("gateActivateForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const code = normCode($g("gateCode2").value);
      if (code.length < 6) return setStatus("Escribe el código completo.");
      busy(e.target, true);
      await redeem(code, false);
      busy(e.target, false);
    });

    $g("gateSignout").addEventListener("click", async () => {
      store.del(PENDING_KEY);
      try { await sb()?.auth.signOut(); } catch (_) { /* nada */ }
      setTimeout(() => location.replace(location.pathname), 600);
    });

    $g("gateRetry").addEventListener("click", () => location.reload());
  }

  /* ---------- Mientras la puerta está abierta, nada se abre encima ---------- */
  let openSheetBase = null;
  let startTourBase = null;
  function guardApp() {
    openSheetBase = openSheet;
    openSheet = function (id) {
      if (open && !passed) { if (!queuedSheets.includes(id)) queuedSheets.push(id); return document.getElementById(id); }
      return openSheetBase(id);
    };
    startTourBase = startTour;
    startTour = function () {
      if (open && !passed) { tourPending = true; return; }
      return startTourBase();
    };
  }

  function setup() {
    build();
    wire();
    guardApp();
    checkGoogle();
    // Vía rápida: esta cuenta ya se verificó en este dispositivo.
    const uid = storedUserId();
    if (uid && store.get(MEMBER_KEY) === uid) passed = true;
    else showGate("loading");
    evaluate();
    // Revisa de nuevo al entrar o salir de una cuenta (incluye la vuelta desde Google).
    const t = setInterval(() => {
      const client = sb();
      if (!client) return;
      clearInterval(t);
      client.auth.onAuthStateChange((event) => {
        if (event === "SIGNED_IN" || event === "USER_UPDATED") setTimeout(evaluate, 0);
      });
    }, 200);
    setTimeout(() => clearInterval(t), 30000);
  }

  // Corre justo después de que app.js prepara la interfaz.
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setup);
  else setup();
})();
