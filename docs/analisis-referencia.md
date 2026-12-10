# Análisis de la referencia y decisiones

## Referencia de lógica (video de TikTok)

El link de TikTok no se pudo abrir desde el entorno de trabajo (red bloqueada). Se analizó el video del mismo flujo subido al proyecto (40 s, sin audio): una web de turnos para uñas con este recorrido:

1. Inicio con héroe verde, galería de diseños, servicios y precios, horarios y mapa.
2. Reservar, paso 1: elegir servicio en tarjetas con precio y marca de "Elegido".
3. Paso 2: calendario mensual (lunes primero) con días disponibles y grilla de horarios.
4. Paso 3: datos (nombre, teléfono/WhatsApp, email) con resumen del turno al costado; el botón se habilita al completar.
5. Pantalla "¡Turno reservado!" con resumen y botón "Ver mis turnos".
6. Mis turnos: lista con opción de cancelar.

Tecnologías inferidas por lo visual (sin narración que lo confirme): SPA en React con estado en el navegador (localStorage), serif tipo Cormorant Garamond para títulos y una sans redondeada para el texto, transiciones suaves entre pasos. Se replicó esa lógica con React + Vite + Tailwind + Motion.

## Mejoras sobre la referencia

- Los horarios dependen de la duración de cada servicio y nunca se superponen.
- Días sin lugar y días cerrados marcados en el calendario; preselección del primer día con lugar.
- Revalidación del horario al confirmar.
- Validación inline con mensajes claros; los datos de la clienta se recuerdan para la próxima reserva.
- Aviso en vivo del próximo turno libre en el inicio.
- Historial de turnos (realizados y cancelados).

## Identidad visual

Tomada del moodboard e Instagram de Küyen: verde terciopelo, beige, blanco hueso, madera y dorado; luna creciente con ramas de olivo; arcos (el nicho de esmaltes del local) como recurso gráfico; listones de madera como textura.
