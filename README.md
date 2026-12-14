<p align="center">
  <img src="icons/ritual-512.png" alt="Ritual" width="120">
</p>

<h1 align="center">Ritual</h1>

<p align="center">
  <strong>Tus hábitos diarios convertidos en una aventura.</strong><br>
  Gana experiencia, sube de nivel e incuba mascotas.
</p>

<p align="center">
  <a href="https://miguelionlon.github.io/Ritual-/"><strong>🔥 Abrir Ritual</strong></a> ·
  <a href="https://miguelionlon.github.io/Ritual-/privacidad.html">Privacidad</a>
</p>

<p align="center">
  <img src="cosmetics/banners/lava-volcan.png" alt="Banner del Reino volcánico" width="32%">
  <img src="cosmetics/banners/castillo-cerezos.png" alt="Banner del Jardín de cerezos" width="32%">
  <img src="cosmetics/banners/aurora-helada.png" alt="Banner de la Aurora helada" width="32%">
</p>

---

## 🚀 Cómo usarla

Abre [la app](https://miguelionlon.github.io/Ritual-/) en Chrome y empieza. Para instalarla, usa el menú ⋮ de Chrome → **Instalar app**. Las cuentas son opcionales: sirven para sincronizar tu progreso entre dispositivos.

## ✨ Qué puedes hacer

- **Hábitos y misiones**: hábitos diarios, semanales o mensuales, con los días que te tocan, y misiones con fecha.
- **Progreso de aventurero**: XP, niveles, rangos, monedas, rachas, logros y títulos.
- **Mascotas**: incuba huevos y míralas crecer en 8 etapas. Hay 5 especies por rareza: Brotín, Búho arcano, Grifo, Fénix y Kitsune. Tu compañera te da un poder.
- **Escenarios**: cada uno cambia el fondo, las partículas, la música y el color de toda la app.
- **Diario y estadísticas**: calendario, mapa de constancia y porcentaje por hábito.
- **Recordatorios** en el teléfono, a la hora que elijas.
- **Funciona sin conexión** y se instala como app.

## 🗺️ Lo que viene

- Versión para Android en la Play Store.
- Más mascotas y escenarios.

---

## 🛠️ Para desarrolladores

App web progresiva (PWA) en JavaScript sin frameworks, publicada en GitHub Pages, con Supabase para las cuentas y la base de datos.

| Archivo | Contenido |
| --- | --- |
| `index.html` | Estructura de la app y diálogos |
| `styles.css` | Estilos y temas |
| `app.js` | Lógica del juego, render y cuenta |
| `session.js` | Cierre de sesión: guarda en la nube y deja el dispositivo limpio |
| `evolve.js` | Mascotas pixel art, evolución y cofres |
| `creator.js` | Cosas del creador, regalos y eventos de XP doble |
| `mood.js` | Estado de ánimo |
| `share.js` | Compartir mi racha como imagen para historias |
| `fx.js` | Partículas, confeti, sonido y vibración |
| `themes.js` | Escenarios: colores, fuentes y fondos |
| `music.js` | Música generativa por escenario |
| `pets.js` | Mascotas: especies, etapas y poderes |
| `social.js` | Recordatorios push y estadísticas diarias |
| `stats.js` | Estadísticas del Diario |
| `tour.js` | Recorrido guiado |
| `privacidad.html` | Política de privacidad |
| `sw.js` | Caché sin conexión |
| `config.js` | URL y clave **pública** de Supabase |

Los scripts se cargan en este orden y comparten variables globales: `config.js`, Supabase, `fx.js`, `themes.js`, `music.js`, `pets.js`, `app.js`, `session.js`, `social.js`, `stats.js` y `tour.js`. Después de que `app.js` prepara la interfaz se cargan `evolve.js` (que carga `creator.js`), `mood.js` y `share.js`.

**Supabase**

- Guarda las cuentas y el progreso (`ritual_progress`).
- Recordatorios push: `ritual_push_subscriptions`, `ritual_daily_stats` y la función `ritual-reminders`, que `pg_cron` llama cada 10 minutos.

---

<p align="center">Hecho en Chile 🇨🇱 por Miguel</p>
