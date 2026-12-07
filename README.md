<p align="center">
  <img src="icons/ritual-512.png" alt="Ritual" width="120">
</p>

<h1 align="center">Ritual</h1>

<p align="center">
  <strong>Tus hábitos diarios convertidos en una aventura.</strong><br>
  Gana experiencia, sube de nivel, incuba mascotas y desafía a tus amigos.
</p>

<p align="center">
  <a href="https://miguelionlon.github.io/Ritual-/"><strong>🔥 Abrir Ritual</strong></a> ·
  <a href="https://discord.gg/pdEtZrs6a8">Discord</a> ·
  <a href="https://miguelionlon.github.io/Ritual-/privacidad.html">Privacidad</a>
</p>

<p align="center">
  <img src="cosmetics/banners/lava-volcan.png" alt="Banner del Reino volcánico" width="32%">
  <img src="cosmetics/banners/castillo-cerezos.png" alt="Banner del Jardín de cerezos" width="32%">
  <img src="cosmetics/banners/aurora-helada.png" alt="Banner de la Aurora helada" width="32%">
</p>

---

## 🧪 Beta cerrada

Ritual está en **beta cerrada** (versión 0.9). Para entrar necesitas un **código de invitación**:

1. Únete al [servidor de Discord de Ritual](https://discord.gg/pdEtZrs6a8).
2. En **#consigue-tu-codigo**, reacciona con 🎟️ al mensaje fijado y te llegará tu código por mensaje privado.
3. Abre [la app](https://miguelionlon.github.io/Ritual-/) en Chrome, escribe tu código y crea tu cuenta.
4. Instálala desde el menú ⋮ de Chrome → **Instalar app**.

<p align="center">
  <a href="https://discord.gg/pdEtZrs6a8"><img src="discord-qr.svg" alt="Código QR para unirte al Discord de Ritual" width="200"></a><br>
  <sub>Escanea para unirte al Discord</sub>
</p>

¿Encontraste un error o tienes una idea? En la app, ve a **Ajustes → 🐞 Enviar opinión o error**.

## ✨ Qué puedes hacer

- **Hábitos y misiones**: hábitos diarios, semanales o mensuales, con los días que te tocan, y misiones con fecha.
- **Progreso de aventurero**: XP, niveles, rangos, monedas, rachas, logros y títulos.
- **Mascotas**: incuba huevos y míralas crecer en 8 etapas. Hay 5 especies por rareza: Brotín, Búho arcano, Grifo, Fénix y Kitsune. Tu compañera te da un poder.
- **Escenarios**: cada uno cambia el fondo, las partículas, la música y el color de toda la app.
- **Amigos y desafíos**: racha compartida, duelo semanal de XP y misión en equipo.
- **Diario y estadísticas**: calendario, mapa de constancia y porcentaje por hábito.
- **Recordatorios** en el teléfono, a la hora que elijas.
- **Funciona sin conexión** y se instala como app.

## 🗺️ Lo que viene

- Iniciar sesión con Google.
- Versión para Android en la Play Store.
- Más mascotas, escenarios y desafíos.

---

## 🛠️ Para desarrolladores

App web progresiva (PWA) en JavaScript sin frameworks, publicada en GitHub Pages, con Supabase para las cuentas y la base de datos.

| Archivo | Contenido |
| --- | --- |
| `index.html` | Estructura de la app y diálogos |
| `styles.css` | Estilos y temas |
| `app.js` | Lógica del juego, render, cuenta y amigos |
| `session.js` | Cierre de sesión: guarda en la nube y deja el dispositivo limpio |
| `beta.js` | Etiqueta Beta, formulario de opiniones y registro de errores |
| `gate.js` | Acceso a la beta: código de invitación y cuenta obligatoria |
| `fx.js` | Partículas, confeti, sonido y vibración |
| `themes.js` | Escenarios: colores, fuentes y fondos |
| `music.js` | Música generativa por escenario |
| `pets.js` | Mascotas: especies, etapas y poderes |
| `social.js` | Recordatorios push, estadísticas diarias y desafíos |
| `stats.js` | Estadísticas del Diario |
| `tour.js` | Recorrido guiado |
| `privacidad.html` | Política de privacidad |
| `sw.js` | Caché sin conexión |
| `config.js` | URL y clave **pública** de Supabase |

Los scripts se cargan en este orden y comparten variables globales: `config.js`, Supabase, `fx.js`, `themes.js`, `music.js`, `pets.js`, `app.js`, `session.js`, `beta.js`, `gate.js`, `social.js`, `stats.js` y `tour.js`.

**Supabase**

- Las tablas de progreso, perfiles y amigos solo aceptan cuentas que estén en la beta (`is_beta_member()`).
- Los códigos de invitación se validan en el servidor con `check_beta_code` y `redeem_beta_code`.
- `ritual_feedback` y `ritual_errors` reciben opiniones y errores. La app puede enviarlos, pero no leerlos.
- Recordatorios push: `ritual_push_subscriptions` y la función `ritual-reminders`, que `pg_cron` llama cada 10 minutos.

Al publicar un cambio en `main`, se anuncia solo en el canal #anuncios de Discord. Si no quieres anunciarlo, agrega `[sin anuncio]` al mensaje del cambio.

---

<p align="center">Hecho en Chile 🇨🇱 por Miguel</p>
