# Ritual

Ritual convierte tus hábitos diarios en una aventura. Organiza metas, gana experiencia, reúne títulos, incuba dragones y registra tu progreso en el Diario del Aventurero.

## Qué incluye

- **Hoy**: anillo de progreso del día, racha, misión diaria y hábitos diarios, semanales y mensuales (con repeticiones).
- **Misiones**: objetivos puntuales con fecha y pactos de monedas opcionales.
- **Aventurero**: ficha con banner, nivel y rango, tienda, colección, inventario, mascotas, escenarios y amigos.
- **Diario**: calendario con días cumplidos, eventos y notas.
- **Escenarios**: cada fondo cambia la imagen, las partículas (brasas, pétalos, luciérnagas, lluvia con relámpagos, polvo dorado, nieve) y el color de toda la app.
- Efectos al completar (ráfagas, confeti, XP flotante), sonidos sintetizados y vibración, todo desactivable en Ajustes.
- Funciona sin conexión (PWA) y se puede sincronizar con una cuenta de Supabase.

## Estructura

| Archivo | Contenido |
| --- | --- |
| `index.html` | Estructura de la app y diálogos |
| `styles.css` | Estilos y temas |
| `app.js` | Lógica del juego, render, cuenta y amigos |
| `fx.js` | Partículas, confeti, sonido y vibración |
| `sw.js` | Caché sin conexión |
| `config.js` | URL y clave **pública** de Supabase |

Los datos se guardan en `localStorage` con la clave `ritual-routine-v1`; el formato es compatible con versiones anteriores.
