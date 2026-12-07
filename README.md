# Ritual

Ritual convierte tus hábitos diarios en una aventura. Organiza metas, gana experiencia, reúne títulos, incuba mascotas y registra tu progreso en el Diario del Aventurero.

## Qué incluye

- **Hoy**: anillo de progreso del día, racha, misión diaria y hábitos diarios, semanales y mensuales (con repeticiones).
- **Misiones**: objetivos puntuales con fecha y pactos de monedas opcionales.
- **Aventurero**: ficha con banner, nivel y rango, tienda, colección, inventario, mascotas, escenarios y amigos.
- **Diario**: calendario con días cumplidos, eventos y notas.
- **Escenarios**: cada fondo cambia la imagen, las partículas (brasas, pétalos, luciérnagas, lluvia con relámpagos, polvo dorado, nieve) y el color de toda la app.
- Efectos al completar (ráfagas, confeti, XP flotante), sonidos sintetizados y vibración, todo desactivable en Ajustes.
- **Horario por hábito**: elige qué días te toca cada hábito; los demás días descansa sin romper la racha.
- **Mascotas por rareza**: Brotín (común), Búho arcano (raro), Grifo (épico), Fénix (legendario) y Kitsune (mítico). Cada una tiene 8 etapas de 8 cuadros (`pet/<mascota>.webp`) y un poder si es tu compañera. Los huevos se ganan con rachas, cofres semanales, logros y desafíos.
- **Logros por categoría** (bronce, plata y oro) con monedas, huevos y títulos.
- **Estadísticas**: mapa de constancia, días de la semana, porcentaje por hábito y totales por mes.
- **Desafíos con amigos**: racha compartida, duelo semanal de XP y misión en equipo.
- **Recordatorios push** en el teléfono (requiere cuenta).
- **Música generada** en vivo según el escenario, además de las pistas clásicas.
- **Recorrido guiado** y **copia de seguridad** (exportar e importar).
- Funciona sin conexión (PWA) y se puede sincronizar con una cuenta de Supabase.

## Estructura

| Archivo | Contenido |
| --- | --- |
| `index.html` | Estructura de la app y diálogos |
| `styles.css` | Estilos y temas |
| `app.js` | Lógica del juego, render, cuenta y amigos |
| `fx.js` | Partículas, confeti, sonido y vibración |
| `themes.js` | Escenarios: colores, fuentes, voces y fondos dibujados en SVG |
| `music.js` | Música generativa por escenario |
| `pets.js` | Mascotas: especies, etapas, cuadros de la hoja y poderes |
| `social.js` | Recordatorios push, estadísticas diarias y desafíos |
| `stats.js` | Estadísticas del Diario |
| `tour.js` | Recorrido guiado |
| `sw.js` | Caché sin conexión |
| `config.js` | URL y clave **pública** de Supabase |

Los datos se guardan en `localStorage` con la clave `ritual-routine-v1`; el formato es compatible con versiones anteriores.

## Servidor (Supabase)

- `get_ritual_public_profile`: devuelve solo los datos de la ficha que cada persona decidió compartir.
- `ritual_daily_stats`, `ritual_challenges` y `respond_ritual_challenge`: desafíos entre amigos.
- `ritual_push_subscriptions` y la función `ritual-reminders` (llamada por `pg_cron` cada 10 minutos): recordatorios push.
